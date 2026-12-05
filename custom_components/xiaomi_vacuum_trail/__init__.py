"""小米扫地机轨迹同步：集成入口。

推荐用 UI 配置：设置 → 设备与服务 → 添加集成 → 搜索 Xiaomi Vacuum Trail。
也保留 configuration.yaml 方式（兼容旧用户）：

    xiaomi_vacuum_trail:
      interval: 4
      did: "1234567890"
      vacuum_entity: vacuum.xxx
      model / uid / user / password   # 可用 !secret 引用 secrets.yaml
"""
from __future__ import annotations

import logging

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import discovery
from homeassistant.helpers.typing import ConfigType

from .const import (
    CONF_DID, CONF_INTERVAL, CONF_MODEL, CONF_PIID, CONF_PWD, CONF_SESSION,
    CONF_SIID, CONF_UID, CONF_USER, CONF_VACUUM, DEFAULT_INTERVAL,
    DEFAULT_PIID, DEFAULT_SIID, DOMAIN,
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
    """YAML 配置入口（兼容）；UI 配置的 entry 由 async_setup_entry 处理。"""
    conf = dict(config.get(DOMAIN) or {})
    hass.data.setdefault(DOMAIN, {})

    # 有 UI entry 时以 UI 为准；没 entry 且有 YAML 配置时启动旧模式
    if conf:
        from . import vac_core
        vac_core.configure(
            model=conf.get(CONF_MODEL), did=conf.get(CONF_DID),
            uid=conf.get(CONF_UID), user=conf.get(CONF_USER), pwd=conf.get(CONF_PWD),
        )
        recorder = TrailRecorder(hass, conf)
        await recorder.async_init()
        hass.data[DOMAIN]['recorder'] = recorder
        hass.async_create_task(
            discovery.async_load_platform(hass, 'sensor', DOMAIN, {}, config))
        _async_register_ws(hass)
        _async_register_services(hass)
        await recorder.async_start()
        _LOGGER.info('%s: YAML 模式启动，间隔 %ss', DOMAIN, recorder.interval)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """UI 配置入口：从 entry.data 注入凭据与会话。"""
    from . import vac_core
    data = dict(entry.data)
    options = dict(entry.options)
    conf = {**data, **options}

    vac_core.configure(
        model=conf.get(CONF_MODEL), did=conf.get(CONF_DID),
        uid=conf.get(CONF_UID), user=conf.get(CONF_USER), pwd=conf.get(CONF_PWD),
    )
    vac_core.set_session(conf.get(CONF_SESSION))

    recorder = TrailRecorder(hass, conf)
    await recorder.async_init()
    hass.data.setdefault(DOMAIN, {})['recorder'] = recorder
    _async_register_ws(hass)
    _async_register_services(hass)
    await recorder.async_start()

    entry.async_on_unload(entry.add_update_listener(_async_update_listener))
    await hass.config_entries.async_forward_entry_setups(entry, ['sensor'])
    _LOGGER.info('%s: UI 模式启动（%s），间隔 %ss', DOMAIN, entry.title, recorder.interval)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    recorder = (hass.data.get(DOMAIN) or {}).get('recorder')
    if recorder:
        await recorder.async_stop()
        hass.data[DOMAIN].pop('recorder', None)
    await hass.config_entries.async_unload_platforms(entry, ['sensor'])
    return True


async def _async_update_listener(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """选项变更后重载。"""
    await hass.config_entries.async_reload(entry.entry_id)


def _get_recorder(hass: HomeAssistant) -> TrailRecorder | None:
    # WS 命令运行时才取 recorder，reload 后自动指向新实例
    return (hass.data.get(DOMAIN) or {}).get('recorder')


def _async_register_ws(hass: HomeAssistant) -> None:
    """前端（3D 户型页 / 扫地机页）通过 WebSocket 取轨迹，免额外鉴权。"""
    from homeassistant.components import websocket_api

    # 重复注册保护（YAML 与 UI 可能都调用）
    if hass.data[DOMAIN].get('_ws_registered'):
        return
    hass.data[DOMAIN]['_ws_registered'] = True

    @websocket_api.websocket_command(
        {
            vol.Required('type'): f'{DOMAIN}/trail',
            vol.Optional('track', default=-1): vol.Coerce(int),
        }
    )
    @websocket_api.async_response
    async def _ws_trail(hass, connection, msg):
        rec = _get_recorder(hass)
        connection.send_result(msg['id'], rec.snapshot(msg['track']) if rec else {})

    websocket_api.async_register_command(hass, _ws_trail)

    @websocket_api.websocket_command({vol.Required('type'): f'{DOMAIN}/map'})
    @websocket_api.async_response
    async def _ws_map(hass, connection, msg):
        rec = _get_recorder(hass)
        connection.send_result(msg['id'], rec.map_snapshot() if rec else {})

    websocket_api.async_register_command(hass, _ws_map)

    @websocket_api.websocket_command({vol.Required('type'): f'{DOMAIN}/extras'})
    @websocket_api.async_response
    async def _ws_extras(hass, connection, msg):
        rec = _get_recorder(hass)
        connection.send_result(msg['id'], {
            'meta': rec.map_meta if rec else None,
            'extras': rec.map_extras if rec else None,
        })

    websocket_api.async_register_command(hass, _ws_extras)


def _async_register_services(hass: HomeAssistant) -> None:
    if hass.data[DOMAIN].get('_services_registered'):
        return
    hass.data[DOMAIN]['_services_registered'] = True

    async def _reset(call):
        rec = _get_recorder(hass)
        if rec:
            await rec.async_reset()

    async def _import(call):
        rec = _get_recorder(hass)
        if rec:
            await rec.async_import(
                call.data.get('points'), call.data.get('area'), call.data.get('duration'))

    hass.services.async_register(DOMAIN, 'reset', _reset)
    hass.services.async_register(
        DOMAIN, 'import_track', _import,
        schema=vol.Schema({
            vol.Required('points'): list,
            vol.Optional('area'): vol.Coerce(float),
            vol.Optional('duration'): vol.Coerce(int),
        }),
    )
