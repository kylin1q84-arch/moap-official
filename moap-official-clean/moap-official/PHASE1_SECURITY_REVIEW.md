# 第一阶段：上线前数据库权限验收

仓库 03_functions.sql 依赖 public.is_admin() 和 profiles.role；05_rls.sql 声明禁止直接写入，但生产前端旧版为公开录入，因此仓库旧脚本不能证明当前生产权限。旧 RPC 脚本未保存精准对位，不能直接覆盖生产函数。当前连接仅列出 ai-drama-dashboard，未确认 MOAP 项目；本次不修改任何数据库。

预览前端：公开读取，默认只读，登录后 getUser + is_admin RPC 返回 true 才显示录入；保存前重新验证。前端保护不能替代服务端授权。

上线门槛（在正确的 MOAP 项目、先备份且在测试环境验证）：
1. 只读检查 pg_policies、各表 RLS、anon/authenticated 的写入权限、pg_proc 的 RPC 定义和 EXECUTE ACL、profiles 的角色修改权限；确认生产函数是否接受并原子保存 matchups。
2. 保留 anon 对公开统计表的 SELECT；禁止匿名或普通账号直接写入牌局、成绩、对位、荣誉、赛季和角色表。撤销 PUBLIC/anon 的写入 RPC 执行权限；核实 authenticated 入口内部以受保护的角色表检查 auth.uid()，不得仅依靠登录或用户可修改的 metadata。管理员帐号需要用户确认，不创建或猜测帐号。
3. 服务端校验参赛人数、唯一性、非空整数、零和、共同 MVP、方向格完整及缺席排除、方向行和、ID/轮次并发唯一、事务及审计。现有分段归档与精准对位规则保持。
4. 在隔离环境实测访客与普通账号写入拒绝、管理员正常录入、完整矩阵及回读、失败回滚、重复提交防护；生产数据不用于测试写入。
5. 确认管理员登录可用、公开查询不受影响后再合并。若仍希望公开录入，须明确接受风险并另行设计服务端受控录入方案。

写入开关默认关闭，预览环境即使管理员登录成功也不可写入。生产环境必须同时满足 VERCEL_ENV=production、MOAP_ENTRY_WRITE_VERIFIED=true、已验证管理员和同步成功才允许前端提交。仅在服务端验收通过后设置开关；它不是服务端安全边界。构建禁止非公开 Supabase key（只接受 publishable 或 legacy anon）。
