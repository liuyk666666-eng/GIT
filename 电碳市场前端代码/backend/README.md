# 电碳市场前端服务

## 启动前端

如果使用 pnpm（推荐）：
```bash
npx pnpm dev:client
```


# 电碳市场后端服务
```bash
cd backend
D:\Anaconda3\envs\py39\python.exe -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## 访问服务

启动后，服务将在以下地址运行：

- API文档（Swagger UI）: http://localhost:8000/docs
- API文档（ReDoc）: http://localhost:8000/redoc
- 健康检查: http://localhost:8000/api/health

## 注意事项

1. 确保端口8000未被占用
2. 如果修改了代码，使用 `--reload` 参数会自动重载
3. 前端服务需要运行在 http://localhost:3000（已在CORS中配置）


