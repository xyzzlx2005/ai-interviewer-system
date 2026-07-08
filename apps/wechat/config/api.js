/**
 * API 配置
 *
 * 开发工具中：使用 localhost 即可
 * 真机调试时：将 API_HOST 改为电脑的局域网 IP（如 http://192.168.1.100:8000）
 *   - Windows: ipconfig 查看 IPv4 地址
 *   - Mac: ifconfig 查看 en0 的 inet 地址
 */
const API_HOST = 'http://10.86.80.205:8000'

module.exports = {
  API_HOST,
  API_BASE: `${API_HOST}/api`,
}
