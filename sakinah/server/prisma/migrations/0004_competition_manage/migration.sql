-- Running a competition is its own job: publishing content and judging entries
-- are different permissions, because the second one moves people's ranks.
insert into permissions (id, key, label_ar, label_en)
values ('perm_competition_manage', 'competition:manage', 'إدارة المسابقات', 'Manage competitions')
on conflict (key) do nothing;

insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r, permissions p
where r.name = 'admin' and p.key = 'competition:manage'
on conflict do nothing;
