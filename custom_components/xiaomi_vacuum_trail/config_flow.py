"""Xiaomi Vacuum Trail — UI 配置流程（HA 设置 → 设备与服务 → 添加集成）。

支持两种方式拿到米家会话：
1. 账号密码登录（推荐）：提交后在 executor 里登录，命中二次验证时展示 URL，
   用户在手机米家确认后点「重试」即可（复用同一个 deviceId 免再次验证）。
2. 直接粘贴 cookie JSON：从抓包/米家 App 导出的完整 cookie 字典。

拿到的 session 存进 config entry.data，不落盘到集成目录，避免敏感信息进仓库。
"""
from __future__ import annotations

import json
import logging
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigFlow, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers import config_validation as cv

from . import vac_core
from .const import (
    CONF_COOKIE, CONF_DEVICE_ID, CONF_DID, CONF_INTERVAL, CONF_MODEL,
    CONF_PWD, CONF_SESSION, CONF_SIID, CONF_PIID, CONF_UID, CONF_USER,
    CONF_VACUUM, DEFAULT_INTERVAL, DEFAULT_MODEL, DEFAULT_PIID, DEFAULT_SIID,
    DOMAIN,
)

_LOGGER = logging.getLogger(__name__)

# 表单里需要用户填的账号相关字段
_ACCOUNT_FIELDS = {
    vol.Required(CONF_USER): str,
    vol.Required(CONF_PWD): str,
    vol.Optional(CONF_MODEL, default=DEFAULT_MODEL): str,
    vol.Optional(CONF_DID): cv.string,
    vol.Optional(CONF_UID): cv.string,
}


def _validate_cookie(raw: str) -> dict | None:
    """解析用户粘贴的 cookie JSON，至少要有 ssecurity 才可用。"""
    try:
        data = json.loads(raw) if isinstance(raw, str) else dict(raw)
    except (ValueError, TypeError):
        return None
    if not isinstance(data, dict) or not data.get("ssecurity"):
        return None
    if not data.get("userId"):
        data["userId"] = data.get("cUserId", "")
    data.setdefault("deviceId", vac_core.get_device_id())
    return data


class XiaomiVacuumTrailFlowHandler(ConfigFlow, domain=DOMAIN):
    """config flow：添加集成。"""

    VERSION = 1

    def __init__(self) -> None:
        self._pending: dict[str, Any] = {}
        self._device_id: str | None = None
        self._notice: str | None = None

    async def async_step_user(self, user_input=None) :
        """第一步：账号密码 或 直接粘贴 cookie。"""
        errors: dict[str, str] = {}
        if user_input is not None:
            # 单一实例：已配置过则提示
            await self.async_set_unique_id(DOMAIN)
            self._abort_if_unique_id_configured()

            cookie_raw = user_input.pop(CONF_COOKIE, None)
            user_input.pop("use_cookie", None)
            self._pending = dict(user_input)
            self._device_id = user_input.get(CONF_DEVICE_ID) or vac_core.get_device_id()
            self._pending[CONF_DEVICE_ID] = self._device_id

            if cookie_raw:
                session = _validate_cookie(cookie_raw)
                if session is None:
                    errors["base"] = "invalid_cookie"
                else:
                    return self._entry_with_session(session)
            else:
                result = await self.hass.async_add_executor_job(
                    vac_core.login, user_input[CONF_USER], user_input[CONF_PWD], self._device_id)
                if "session" in result:
                    return self._entry_with_session(result["session"])
                if result.get("need_verify"):
                    self._notice = result.get("notification_url")
                    return await self.async_step_verify()
                errors["base"] = "login_failed"

        schema = vol.Schema({
            **_ACCOUNT_FIELDS,
            vol.Optional(CONF_DEVICE_ID): cv.string,
            vol.Optional("use_cookie"): cv.boolean,
            vol.Optional(CONF_COOKIE): str,
        })
        return self.async_show_form(step_id="user", data_schema=schema, errors=errors)

    async def async_step_verify(self, user_input=None) :
        """二次验证：展示 URL，用户手机确认后点重试。"""
        if user_input is not None:
            result = await self.hass.async_add_executor_job(
                vac_core.login, self._pending[CONF_USER], self._pending[CONF_PWD], self._device_id)
            if "session" in result:
                return self._entry_with_session(result["session"])
            if result.get("need_verify"):
                self._notice = result.get("notification_url")
                return self.async_show_form(
                    step_id="verify",
                    data_schema=vol.Schema({}),
                    errors={"base": "still_verify"},
                    description_placeholders={"url": self._notice or ""},
                )
            return self.async_show_form(
                step_id="verify", data_schema=vol.Schema({}),
                errors={"base": "login_failed"},
                description_placeholders={"url": self._notice or ""})

        return self.async_show_form(
            step_id="verify",
            data_schema=vol.Schema({}),
            description_placeholders={"url": self._notice or ""},
        )

    def _entry_with_session(self, session: dict) :
        data = {**self._pending, CONF_SESSION: session}
        title = f"小米扫地机 {self._pending.get(CONF_DID) or self._pending[CONF_USER]}"
        return self.async_create_entry(title=title, data=data)

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return XiaomiVacuumTrailOptionsFlow(config_entry)


class XiaomiVacuumTrailOptionsFlow(OptionsFlow):
    """选项：改轮询间隔、绑定实体、重新登录。"""

    def __init__(self, config_entry) -> None:
        self._entry = config_entry

    async def async_step_init(self, user_input=None) :
        errors: dict[str, str] = {}
        if user_input is not None:
            cookie_raw = user_input.pop(CONF_COOKIE, None)
            relogin = user_input.pop("relogin", False)
            if cookie_raw:
                session = _validate_cookie(cookie_raw)
                if session is None:
                    errors["base"] = "invalid_cookie"
                else:
                    new_data = {**self._entry.data, CONF_SESSION: session}
                    self.hass.config_entries.async_update_entry(self._entry, data=new_data)
                    return self.async_create_entry(title="", data=user_input)
            elif relogin:
                result = await self.hass.async_add_executor_job(
                    vac_core.login,
                    self._entry.data[CONF_USER], self._entry.data[CONF_PWD],
                    self._entry.data.get(CONF_DEVICE_ID))
                if "session" in result:
                    new_data = {**self._entry.data, CONF_SESSION: result["session"]}
                    self.hass.config_entries.async_update_entry(self._entry, data=new_data)
                    return self.async_create_entry(title="", data=user_input)
                errors["base"] = "login_failed"

            if not errors:
                return self.async_create_entry(title="", data=user_input)

        data = self._entry.data
        schema = vol.Schema({
            vol.Optional(CONF_INTERVAL, default=data.get(CONF_INTERVAL, DEFAULT_INTERVAL)):
                vol.All(vol.Coerce(int), vol.Range(min=2, max=120)),
            vol.Optional(CONF_VACUUM, default=data.get(CONF_VACUUM, "")): cv.string,
            vol.Optional(CONF_SIID, default=data.get(CONF_SIID, DEFAULT_SIID)): vol.Coerce(int),
            vol.Optional(CONF_PIID, default=data.get(CONF_PIID, DEFAULT_PIID)): vol.Coerce(int),
            vol.Optional("relogin", default=False): cv.boolean,
            vol.Optional(CONF_COOKIE, default=""): str,
        })
        return self.async_show_form(step_id="init", data_schema=schema, errors=errors)
