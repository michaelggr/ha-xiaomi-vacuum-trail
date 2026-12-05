"""轨迹记录器。

设计要点：
1. 只在扫地机处于 cleaning/returning 时才去云端拉数据，避免无谓请求。
2. 位置取自 vacuum-map 服务（siid 10 / piid 4）；实测这台机器清扫时该属性返回空，
   所以记录器同时保存「清扫面积 / 时长 / 会话时间」，即使没有点位也有真实数据。
3. 数据落盘到 .storage，重启不丢；最多保留最近 5 次。
"""
from __future__ import annotations

import logging
import math
import re
import time
from datetime import timedelta
from typing import Any, Optional

from homeassistant.core import HomeAssistant
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store

from .const import (
    ACTIVE_STATES, DEFAULT_INTERVAL, DEFAULT_PIID, DEFAULT_SIID, DOMAIN,
    MAX_POINTS, MAX_TRACKS, STORAGE_VERSION,
)

_LOGGER = logging.getLogger(__name__)

# 从实体 id 里抠出 did：vacuum.xiaomi_cn_<数字>_<型号> -> <数字>
_DID_RE = re.compile(r'xiaomi_cn_(\d+)_')


class TrailRecorder:
    """轮询云端位置/面积，维护清扫会话与轨迹。"""

    def __init__(self, hass: HomeAssistant, conf: dict[str, Any]) -> None:
        self.hass = hass
        self.did: Optional[str] = conf.get('did')
        self.entity_id: Optional[str] = conf.get('vacuum_entity')
        self.interval: int = conf.get('interval', DEFAULT_INTERVAL)
        self.siid: int = conf.get('siid', DEFAULT_SIID)
        self.piid: int = conf.get('piid', DEFAULT_PIID)

        self.tracks: list[dict] = []
        self.current: Optional[dict] = None
        self.last_seen = 0.0          # 最近一次成功取到点位的时刻
        self.probe_ok: Optional[bool] = None   # 地图解密是否成功（诊断用）
        self.live_position: Optional[dict] = None  # 实时位置 {x,y,yaw} 网格坐标
        self.map_meta: Optional[dict] = None       # 地图量纲：resolution/origin/width/height/pile
        self.map_grid: Optional[dict] = None       # 栅格渲染数据 {width,height,grid(base64),hash}
        self.map_extras: Optional[dict] = None     # 房间名/地毯（供户型图互补）

        self._store = Store(hass, STORAGE_VERSION, f'{DOMAIN}.state')
        self._unsub = None
        self._tick_count = 0

    # ------------------------------------------------------------------ 初始化
    async def async_init(self) -> None:
        data = await self._store.async_load() or {}
        self.tracks = data.get('tracks', [])
        if self._resolve_entity():
            _LOGGER.info('%s: 绑定扫地机实体 %s（did=%s）', DOMAIN, self.entity_id, self.did)
        else:
            _LOGGER.warning('%s: 没找到小米扫地机实体，等实体出现后再绑定', DOMAIN)

    def _resolve_entity(self) -> bool:
        """确定要跟踪的 vacuum 实体，并从实体 id 反推 did。"""
        candidates = self.hass.states.async_entity_ids('vacuum')
        if self.entity_id and self.entity_id in candidates:
            pass
        else:
            for eid in candidates:
                if 'xiaomi_cn_' in eid:
                    self.entity_id = eid
                    break
            else:
                # 退一步：任意 vacuum 实体
                if candidates:
                    self.entity_id = candidates[0]
        if not self.entity_id:
            return False
        if not self.did:
            m = _DID_RE.search(self.entity_id)
            if m:
                self.did = m.group(1)
        return bool(self.did)

    async def async_start(self) -> None:
        self._unsub = async_track_time_interval(
            self.hass, self._async_tick, timedelta(seconds=self.interval))
        self.hass.async_create_task(self._async_tick())

    async def async_stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None

    # ------------------------------------------------------------------ 云端读取
    def _client(self):
        """复用 xiaomi_home 已经建好的云客户端（自带令牌与续期）。"""
        dom = self.hass.data.get('xiaomi_home') or {}
        clients = dom.get('miot_clients') or {}
        if not clients:
            return None
        if self.did:
            for client in clients.values():
                try:
                    if self.did in (client.device_list or {}):
                        return client
                except Exception:  # noqa: BLE001 - 集成内部结构变化不能拖垮本插件
                    continue
        return next(iter(clients.values()), None)

    async def _async_tick(self, now=None) -> None:
        # 实体还没绑定（集成可能晚于本插件启动）
        if not self.entity_id or not self.did:
            if not self._resolve_entity():
                return

        state = self.hass.states.get(self.entity_id)
        active = bool(state and state.state in ACTIVE_STATES)
        self._tick_count += 1

        if active and self.current is None:
            self.current = {'start': int(time.time()), 'points': [], 'area': 0,
                            'duration': 0, 'status': 'running'}
            _LOGGER.info('%s: 开始记录清扫会话', DOMAIN)

        # 数据源：下载云端地图对象并解密，从里面取 position / paths（本机 10.4 属性返回空）。
        # 清扫时每拍拉；待机时每 5 拍拉一次（也能看到机器人在充电座的位置）。
        # 首次（_tick_count==1）强制拉一次，保证重启后立即可见位置。
        if not active and self._tick_count != 1 and self._tick_count % 5 != 0:
            if self.current is not None:
                await self._async_close()
            return

        data = await self.hass.async_add_executor_job(self._fetch_map)
        if data is None:
            self.probe_ok = False
            return
        self.probe_ok = True
        self.map_meta = {
            'resolution': data.get('resolution'),
            'origin': [data.get('origin_x'), data.get('origin_y')],
            'width': data.get('width'), 'height': data.get('height'),
            'pile': [data.get('pile_x'), data.get('pile_y')],
        }
        self._update_grid(data)  # 栅格底图：hash 变化才重算，前端据此决定是否重画
        self.map_extras = {
            'rooms': [{'id': r.get('id'), 'name': r.get('room_name'),
                       'grid_id': r.get('grid_id'), 'floor': r.get('floor_material'),
                       'name_pos': [r.get('name_pos_x'), r.get('name_pos_y')]}
                      for r in data.get('room_attrs', [])],
            'carpets': data.get('carpets', []),
        }
        # 实时位置（网格坐标），yaw=朝向；待机时也能更新
        position = data.get('position')
        if position:
            self.live_position = {
                'x': position.get('x'), 'y': position.get('y'), 'yaw': position.get('yaw'),
            }

        if not active:
            # 待机：只更新位置，不动轨迹会话
            if self.current is not None:
                await self._async_close()
            return

        # 清扫中：用地图里的 paths.points 整段替换，前端拿到真实完整轨迹
        paths = (data.get('paths') or {}).get('points') or []
        if paths:
            now = int(time.time())
            pts = [[round(p['x'], 2), round(p['y'], 2),
                    now] for p in paths if 'x' in p and 'y' in p]
            self.current['points'] = pts[-MAX_POINTS:]
            self.last_seen = time.time()

        # 面积/时长仍走 xiaomi_home 云客户端（这两个属性真实可用），每 5 拍取一次
        if self._tick_count % 5 == 0:
            client = self._client()
            if client is not None:
                try:
                    area = await client.get_prop_async(self.did, 2, 6)
                    dur = await client.get_prop_async(self.did, 2, 7)
                    if isinstance(area, (int, float)):
                        self.current['area'] = round(area / 100, 2)
                    if isinstance(dur, (int, float)):
                        self.current['duration'] = int(dur)
                except Exception:  # noqa: BLE001
                    pass
            await self._async_save()

    def _update_grid(self, data: dict) -> None:
        """缓存栅格底图原始数据；hash 变化才更新，前端据此判断是否重画。"""
        import hashlib
        map_data = data.get('map_data')
        if not map_data:
            return
        digest = hashlib.md5(map_data.encode()).hexdigest()
        if self.map_grid and self.map_grid.get('hash') == digest:
            return
        self.map_grid = {
            'width': data.get('width'),
            'height': data.get('height'),
            'grid': map_data,          # base64(zlib(字节栅格))，前端用 DecompressionStream 解压
            'hash': digest,
        }

    def _fetch_map(self):
        """同步拉地图：优先实时，失败降级到缓存。任一步异常都不影响返回缓存。"""
        from . import vac_core
        cached = None
        try:
            cached = vac_core.fetch_cached()
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug('%s: 读缓存地图失败 %s', DOMAIN, err)
        try:
            live = vac_core.fetch_live()
            if live:
                return live
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug('%s: 拉实时地图失败 %s', DOMAIN, err)
        if cached:
            return cached
        _LOGGER.warning('%s: 实时与缓存地图都不可用', DOMAIN)
        return None

    @staticmethod
    def _parse_pos(raw: Any) -> Optional[tuple[float, float]]:
        """位置可能是 JSON、'x,y,a' 或 'x y a'，统一解析。"""
        if raw is None:
            return None
        text = str(raw).strip()
        if not text or text in ('unknown', 'unavailable', 'None'):
            return None
        if text.startswith('{'):
            try:
                import json
                obj = json.loads(text)
                x = float(obj.get('x', obj.get('posX')))
                y = float(obj.get('y', obj.get('posY')))
                return (x, y)
            except Exception:  # noqa: BLE001
                return None
        nums = re.split(r'[,;\s|]+', text)
        try:
            return (float(nums[0]), float(nums[1]))
        except (ValueError, IndexError):
            return None

    # ------------------------------------------------------------------ 会话收尾
    async def _async_close(self) -> None:
        cur = self.current
        self.current = None
        if not cur:
            return
        cur['end'] = int(time.time())
        cur['status'] = 'done' if cur['points'] else 'no_track'
        cur['duration'] = cur.get('duration') or (cur['end'] - cur['start'])
        self.tracks.append(cur)
        self.tracks = self.tracks[-MAX_TRACKS:]
        _LOGGER.info('%s: 会话结束，点位 %d 个，面积 %s m²',
                     DOMAIN, len(cur['points']), cur.get('area'))
        await self._async_save()

    async def _async_save(self) -> None:
        await self._store.async_save({'tracks': self.tracks})

    # ------------------------------------------------------------------ 对外查询
    def snapshot(self, track: int = -1) -> dict[str, Any]:
        if track == -1:
            t = self.current or (self.tracks[-1] if self.tracks else None)
        else:
            try:
                t = self.tracks[track]
            except IndexError:
                t = None
        pts = (t or {}).get('points') or []
        return {
            'entity_id': self.entity_id,
            'did': self.did,
            'running': self.current is not None,
            'probe_ok': self.probe_ok,          # False = 该机型不返回坐标
            'point_count': len(pts),
            'points': pts,
            'area': (t or {}).get('area'),
            'duration': (t or {}).get('duration'),
            'start': (t or {}).get('start'),
            'end': (t or {}).get('end'),
            'status': (t or {}).get('status'),
            'track_count': len(self.tracks),
            'position': self.live_position,      # 实时机器人位置（网格坐标）
            'map_meta': self.map_meta,           # 地图量纲，供前端换算像素
            'source': 'v2_map_decrypt',
            'map_hash': (self.map_grid or {}).get('hash'),
            'tick_count': self._tick_count,
            'updated': int(time.time()),
        }

    def map_snapshot(self) -> dict[str, Any]:
        """栅格底图数据（单独命令，避免每次 snapshot 都传 ~90KB）。"""
        return self.map_grid or {}

    def distance(self, track: int = -1) -> float:
        snap = self.snapshot(track)
        pts = snap['points']
        return round(sum(math.dist((a[0], a[1]), (b[0], b[1]))
                         for a, b in zip(pts, pts[1:])), 2)

    # ------------------------------------------------------------------ 供服务调用
    async def async_reset(self) -> None:
        self.tracks = []
        self.current = None
        await self._async_save()

    async def async_import(self, points: list, area=None, duration=None) -> None:
        """导入外部轨迹（例如从别处解码出来的点），便于以后接真图。"""
        clean = []
        for p in points or []:
            try:
                clean.append([round(float(p[0]), 3), round(float(p[1]), 3),
                              int(p[2]) if len(p) > 2 else int(time.time())])
            except (TypeError, ValueError, IndexError):
                continue
        now = int(time.time())
        self.tracks.append({'start': now, 'end': now, 'points': clean,
                            'area': area, 'duration': duration, 'status': 'imported'})
        self.tracks = self.tracks[-MAX_TRACKS:]
        await self._async_save()
