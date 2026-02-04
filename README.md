# Open Door Service

基于 NestJS 的开门服务，通过模拟浏览器请求实现开门功能。

## 功能说明

该服务实现了以下流程：

1. **登录获取 Cookie**：调用登录接口获取 302 响应和 Set-Cookie 值
2. **调用 needCall 接口**：使用获取的 Cookie 调用 `/priority/dc/open/bill/needCall` 接口
3. **执行开门操作**：调用 `/aiot/wechat_accounts/device-entity/open/v1` 接口执行开门

## 安装依赖

```bash
npm install
```

## 运行服务

开发模式：
```bash
npm run start:dev
```

生产模式：
```bash
npm run build
npm run start:prod
```

服务将在 `http://localhost:3000` 启动。

## API 使用

### GET /open-door

执行开门操作。

**查询参数（可选）：**
- `deviceId`: 设备ID（默认：120772353）
- `communityId`: 社区ID（默认：2010110580）

**示例请求：**
```bash
curl http://localhost:3000/open-door
```

或带参数：
```bash
curl http://localhost:3000/open-door?deviceId=120772353&communityId=2010110580
```

**响应格式：**
```json
{
  "success": true,
  "data": {
    "needCall": { ... },
    "openDoor": { ... }
  }
}
```

## 注意事项

1. **Authorization 生成**：当前代码中的 `generateAuthorization` 方法返回的是示例值。实际使用时，需要根据服务端的授权算法实现正确的生成逻辑。

2. **Cookie 管理**：代码会自动处理 Cookie 的合并和传递，包括从 302 响应中提取 Set-Cookie。

3. **错误处理**：如果请求失败，服务会抛出异常，需要在实际使用中添加适当的错误处理。

## 项目结构

```
src/
├── main.ts                    # 应用入口
├── app.module.ts              # 根模块
└── open-door/
    ├── open-door.controller.ts # 控制器
    └── open-door.service.ts    # 服务逻辑
```
