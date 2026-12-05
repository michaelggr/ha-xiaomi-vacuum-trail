"""小米扫地机轨迹同步：集成入口。

用法（configuration.yaml）：
    xiaomi_vacuum_trail:

可选参数：
    did: "1234567890"          # 不填则从 vacuum 实体 id 自动推断
    vacuum_entity: vacuum.xxx  # 不填则自动找 xiaomi_cn 的 vacuum 实体
    interval: 4                # 轮询秒数
    siid/piid: 10/4            # 位置属性
    model / uid / user / password  # 米家账号参数，也可写入 _vac/credentials.json
敏感信息请勿直接写进本文件，推荐用 !secret 引用 secrets.yaml，
或写入集成目录 _vac/credentials.json（已加入 .gitignore）。
"""
from __future__ import annotations

import logging

import voluptuous as vol
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import discovery
from homeassistant.helpers.typing import ConfigType

from .const import (
    CONF_DID, CONF_INTERVAL, CONF_MODEL, CONF_PIID, CONF_PWD, CONF_SIID,
    CONF_UID, CONF_USER, CONF_VACUUM, DEFAULT_INTERVAL, DEFAULT_PIID,
    DEFAULT_SIID, DOMAIN,
)
from .recorder import TrailRecorder

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = vol.Schema(
    {
        DOMAIN: vol.Schema(
            {
                vol.Optional(CONF_DID): cv.string,
                vol.Optional(CONF_VACUUM): cv.entity_id,
                vol.Optional(CONF_INTERVAL, default=DEFAULT_INTERVAL): vol.All(
                    vol.Coerce(int), vol.Range(min=2, max=120)),
                vol.Optional(CONF_SIID, default=DEFAULT_SIID): vol.Coerce(int),
                vol.Optional(CONF_PIID, default=DEFAULT_PIID): vol.Coerce(int),
                vol.Optional(CONF_MODEL): cv.string,
                vol.Optional(CONF_UID): cv.string,
                vol.Optional(CONF_USER): cv.string,
                vol.Optional(CONF_PWD): cv.string,
            },
            extra=vol.ALLOW_EXTRA,
        )
    },
    extra=vol.ALLOW_EXTRA,
)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    conf = dict(config.get(DOMAIN) or {})

    # 米家账号参数：configuration.yaml 优先，未填则由 vac_core 回退到凭据文件
    from . import vac_core
    vac_core.configure(
        model=conf.get(CONF_MODEL), did=conf.get(CONF_DID),
        uid=conf.get(CONF_UID), user=conf.get(CONF_USER), pwd=conf.get(CONF_PWD),
    )

    recorder = TrailRecorder(hass, conf)
    await recorder.async_init()
    hass.data[DOMAIN] = recorder
    await recorder.async_start()

    # 传感器平台（轨迹点数 / 会话摘要）
    hass.async_create_task(
        discovery.async_load_platform(hass, 'sensor', DOMAIN, {}, config))

    _async_register_ws(hass, recorder)
    _async_register_services(hass, recorder)
    _LOGGER.info('%s: 已启动，轮询间隔 %ss', DOMAIN, recorder.interval)
    return True


def _async_register_ws(hass: HomeAssistant, recorder: TrailRecorder) -> None:
    """前端（3D 户型页 / 扫地机页）通过 WebSocket 取轨迹，免额外鉴权。"""
    from homeassistant.components import websocket_api

    @websocket_api.websocket_command(
        {
            vol.Required('type'): f'{DOMAIN}/trail',
            vol.Optional('track', default=-1): vol.Coerce(int),
        }
    )
    @websocket_api.async_response
    async def _ws_trail(hass, connection, msg):
        connection.send_result(msg['id'], recorder.snapshot(msg['track']))

    websocket_api.async_register_command(hass, _ws_trail)

    @websocket_api.websocket_command({vol.Required('type'): f'{DOMAIN}/map'})
    @websocket_api.async_response
    async def _ws_map(hass, connection, msg):
        # 栅格底图原始数据（base64+zlib），前端解压后画真实地图
        connection.send_result(msg['id'], recorder.map_snapshot())

    websocket_api.async_register_command(hass, _ws_map)

    @websocket_api.websocket_command({vol.Required('type'): f'{DOMAIN}/extras'})
    @websocket_api.async_response
    async def _ws_extras(hass, connection, msg):
        # 房间名 / 地毯多边形（供 3D 户型页互补）
        connection.send_result(msg['id'], {
            'meta': recorder.map_meta,
            'extras': recorder.map_extras,
        })

    websocket_api.async_register_command(hass, _ws_extras)


def _async_register_services(hass: HomeAssistant, recorder: TrailRecorder) -> None:
    async def _reset(call):
        await recorder.async_reset()

    async def _import(call):
        await recorder.async_import(
            call.data.get('points'),
            call.data.get('area'),
            call.data.get('duration'),
        )

    hass.services.async_register(DOMAIN, 'reset', _reset)
    hass.services.async_register(
        DOMAIN, 'import_track', _import,
        schema=vol.Schema({
            vol.Required('points'): list,
            vol.Optional('area'): vol.Coerce(float),
            vol.Optional('duration'): vol.Coerce(int),
        }),
    )
