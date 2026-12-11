# MOAP

五人麻将赛事数据平台。

## 运行与部署

- 生产站点：https://moap-official.vercel.app/
- 应用目录：`moap-official-clean/moap-official/`
- 测试：`npm test`
- 构建：`npm run build`
- Vercel 使用现有 Supabase 环境变量 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`。

系统使用云端比赛数据及认证基线。管理员可录入比赛，普通成员只读。当前比赛、结算、荣誉与审计规则详见应用目录中的说明及对应模块。
