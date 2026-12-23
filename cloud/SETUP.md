# CloudBase 预约服务

仓库已经包含一个可部署的 `healthcare-api` 云函数。小程序默认仍是本机演示模式，只有把 `miniprogram/config/backend.js` 改成 `mode: 'cloud'` 并填入 CloudBase 环境编号后，才会调用云端。

## 1. 准备环境

1. 在微信开发者工具打开本项目，确认当前登录账号有小程序和云开发权限。
2. 在云开发控制台创建或选择一个环境。环境编号只写在本机配置中，不要提交到 GitHub。
3. 在项目根目录的 `project.config.json` 中确认 `cloudfunctionRoot` 为 `cloudfunctions/`。本仓库的 Git 版本使用游客占位 AppID，开发者工具本机配置可以继续使用你自己的 AppID。

## 2. 创建数据集合

创建以下集合，并把客户端直接读写权限设为“仅云函数可读写”或等效的拒绝客户端访问规则。

| 集合 | 用途 | 关键字段 |
| --- | --- | --- |
| `workers` | 已审核护工资料与服务端档期 | `_id`, `status`, `enabled`, `name`, `areas`, `services`, `price`, `rest`, `starts`, `activeSlots`, `recentRequests` |
| `bookings` | 预约订单 | `_id`, `openid`, `workerId`, `state`, `date`, `start`, `hours`, `price`, `total` |
| `users` | 家属、护工、运营角色 | `_id`, `role`, `enabled` |
| `workerApplications` | 护工入驻申请，后续运营审核使用 | `_id`, `status`, `profile` |

先录入至少一名真实且已审核的护工，`workers.status` 必须为 `approved`，`enabled` 必须为 `true`。不要把身份证、病历、银行卡或联系方式放进公开的护工资料字段。

## 3. 部署云函数

在微信开发者工具中右键 `cloudfunctions/healthcare-api`，选择上传并部署云函数。函数依赖已锁定在 `cloudfunctions/healthcare-api/package-lock.json`，部署时使用云函数目录中的 `package.json` 安装依赖。

部署完成后，在 `miniprogram/config/backend.js` 的本机副本中填写：

```js
module.exports = {
  mode: 'cloud',
  envId: '你的 CloudBase 环境编号'
}
```

不要把真实环境编号、管理员凭据或 AppSecret 写入仓库。环境编号属于本机项目配置，提交前检查 `git diff`。

## 4. 运营账号与当前线上切片

首个运营账号需要在云开发数据库中人工建立 `users` 文档。文档 `_id` 使用「我的」页面复制的账号编号，字段设置为 `role: 'operator'` 和 `enabled: true`。运营账号不能审核自己的入驻申请。

- 只返回 `approved + enabled` 的护工。
- 预约时服务端重新检查护工、区域、服务、日期、休息日、时长、时段和价格。
- 服务端使用微信调用上下文中的 OPENID，客户端不能指定家属身份。
- 订单号由 OPENID 和客户端请求号在服务端生成，重复点击不会重复创建同一预约。
- 护工档期和订单创建、待确认取消使用数据库事务，减少并发重复预约。
- 订单查询只返回当前微信账号自己的订单。
- 已包含护工入驻申请、运营审核、护工接单、开始服务、完成服务和家属评价的云函数与小程序工作台。
- 目前没有支付、退款、客服投诉、短信通知和自动结算。上线前需要用测试环境做多设备并发验收，并补齐这些运营流程。
