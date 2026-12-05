"""轨迹传感器：把记录器的状态暴露成实体，方便仪表盘直接引用。"""
from __future__ import annotations

import logging

from homeassistant.components.sensor import SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)


async def async_setup_platform(hass, config, async_add_entities,
                               discovery_info=None) -> None:
    recorder = hass.data.get(DOMAIN)
    if recorder is None:
        return
    async_add_entities([VacuumTrailSensor(recorder)])


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry,
                            async_add_entities: AddEntitiesCallback) -> None:
    """UI 配置模式：从 hass.data 取 recorder 建实体。"""
    recorder = (hass.data.get(DOMAIN) or {}).get('recorder')
    if recorder is None:
        return
    async_add_entities([VacuumTrailSensor(recorder)])


class VacuumTrailSensor(SensorEntity):
    """state = 当前/最近一次轨迹的点位数。"""

    _attr_icon = 'mdi:map-marker-path'
    _attr_should_poll = True

    def __init__(self, recorder) -> None:
        self._recorder = recorder
        self._attr_name = '扫地机轨迹'
        self._attr_unique_id = f'{DOMAIN}_points'

    @property
    def native_value(self):
        return self._recorder.snapshot()['point_count']

    @property
    def extra_state_attributes(self):
        snap = self._recorder.snapshot()
        return {
            'vacuum_entity': snap['entity_id'],
            'did': snap['did'],
            'running': snap['running'],
            # False 表示该机型在云端不返回坐标（此时点位恒为 0）
            'position_available': snap['probe_ok'],
            'area_m2': snap['area'],
            'duration_s': snap['duration'],
            'track_status': snap['status'],
            'track_count': snap['track_count'],
            'distance': self._recorder.distance(),
            'last_updated': snap['updated'],
        }
