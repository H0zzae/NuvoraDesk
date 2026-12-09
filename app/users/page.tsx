"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Guard from "@/components/Guard";
import Pager, { PAGE_SIZES } from "@/components/Pager";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL, friendlyError, type Role } from "@/lib/types";

interface UserRow {
  id: string; name: string; email: string; role: Role; created_at: string;
  last_sign_in_at: string | null; open_assigned: number; submitted: number;
}
interface ChangeRow {
  id: number; old_role: Role; new_role: Role; created_at: string;
  user: { name: string } | null; actor: { name: string } | null;
}

const ROLES: Role[] = ["customer", "agent", "admin"];
const ROLE_CLASS: Record<Role, string> = { customer: "r-customer", agent: "r-agent", admin: "r-admin" };
const fmtDate = (s: string | null) => (s ? new Date(s).toLocaleDateString("ko-KR") : "–");

function UsersView() {
  const { profile } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [changes, setChanges] = useState<ChangeRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | Role>("");
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(1);
  // 행마다 고른 새 역할 (적용 전), 저장 중인 행, 행별 오류, 마지막 완료 안내
  const [draft, setDraft] = useState<Record<string, Role>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [rowErr, setRowErr] = useState<Record<string, string>>({});
  const [done, setDone] = useState("");

  const load = useCallback(async () => {
    const [u, c] = await Promise.all([
      supabase.rpc("admin_list_users"),
      supabase.from("role_changes")
        .select("id,old_role,new_role,created_at,user:profiles!role_changes_user_id_fkey(name),actor:profiles!role_changes_changed_by_fkey(name)")
        .order("created_at", { ascending: false }).limit(20),
    ]);
    if (u.error) setLoadErr(friendlyError(u.error.message));
    setUsers((u.data ?? []) as UserRow[]);
    setChanges((c.data ?? []) as unknown as ChangeRow[]);
    setLoaded(true);
  }, []);
  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const m: Record<Role, number> = { customer: 0, agent: 0, admin: 0 };
    users.forEach((u) => { m[u.role]++; });
    return m;
  }, [users]);

  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return users.filter((u) => (!roleFilter || u.role === roleFilter)
      && (!k || u.name.toLowerCase().includes(k) || u.email.toLowerCase().includes(k)));
  }, [users, q, roleFilter]);
  useEffect(() => { setPage(1); }, [q, roleFilter, pageSize]);
  const curPage = Math.min(page, Math.max(1, Math.ceil(shown.length / pageSize)));
  const pageItems = shown.slice((curPage - 1) * pageSize, curPage * pageSize);

  function pick(id: string, role: Role, current: Role) {
    setDone("");
    setRowErr((e) => ({ ...e, [id]: "" }));
    setDraft((d) => {
      const next = { ...d };
      if (role === current) delete next[id]; else next[id] = role;
      return next;
    });
  }

  async function apply(u: UserRow) {
    const role = draft[u.id];
    if (!role) return;
    setSaving(u.id);
    const { data, error } = await supabase.from("profiles").update({ role }).eq("id", u.id).select("id");
    setSaving(null);
    if (error || !data?.length) {
      setRowErr((e) => ({ ...e, [u.id]: error ? friendlyError(error.message) : "이 작업을 할 권한이 없습니다." }));
      return;
    }
    setDraft((d) => { const next = { ...d }; delete next[u.id]; return next; });
    setDone(`${u.name}님의 역할을 ${ROLE_LABEL[u.role]}에서 ${ROLE_LABEL[role]}(으)로 바꿨습니다.`);
    load();
  }

  return (
    <>
      <h1>사용자 권한</h1>
      <p className="sub">가입한 사용자의 역할을 고객·상담원·관리자 중에서 지정합니다. 상담원으로 지정하면 티켓 관리 화면에서 담당자로 고를 수 있습니다.</p>
      <div className="callout">본인의 역할은 바꿀 수 없습니다. 담당 중인 미완료 티켓이 있는 상담원은 담당자를 먼저 바꾼 뒤 고객으로 바꿀 수 있습니다. 모든 변경은 아래 변경 이력에 남습니다.</div>
      {loadErr && <div className="err" role="alert">{loadErr}</div>}
      {!loaded ? <p className="sub">불러오는 중…</p> : (
        <>
          <div className="kpis">
            <div className="panel kpi"><span>전체 사용자</span><b>{users.length}명</b></div>
            {ROLES.map((r) => (
              <div key={r} className="panel kpi"><span>{ROLE_LABEL[r]}</span><b>{counts[r]}명</b></div>
            ))}
          </div>

          <div className="panel">
            <div className="ufilters">
              <div>
                <label htmlFor="uq">검색</label>
                <input id="uq" type="search" placeholder="이름 또는 이메일" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div>
                <label htmlFor="ur">역할</label>
                <select id="ur" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as "" | Role)}>
                  <option value="">전체 ({users.length})</option>
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]} ({counts[r]})</option>)}
                </select>
              </div>
            </div>
            <p className="ok" role="status" aria-live="polite">{done}</p>
            <div className="wrap"><table className="utable">
              <thead><tr><th>사용자</th><th>현재 역할</th><th>가입일</th><th>최근 로그인</th><th>활동</th><th>역할 변경</th></tr></thead>
              <tbody>
                {pageItems.length === 0 && <tr><td colSpan={6} className="hint">조건에 맞는 사용자가 없습니다.</td></tr>}
                {pageItems.map((u) => {
                  const me = u.id === profile?.id;
                  const next = draft[u.id];
                  const sel = next ?? u.role;
                  const err = rowErr[u.id];
                  return (
                    <tr key={u.id} className={next ? "pending" : undefined}>
                      <td>
                        <b>{u.name}</b>{me && <span className="tag">나</span>}
                        <small className="hint ublock">{u.email}</small>
                      </td>
                      <td><span className={`tag ${ROLE_CLASS[u.role]}`}>{ROLE_LABEL[u.role]}</span></td>
                      <td>{fmtDate(u.created_at)}</td>
                      <td>{fmtDate(u.last_sign_in_at)}</td>
                      <td className="hint">
                        문의 {u.submitted}건
                        {u.role !== "customer" && <> · 담당 미완료 {u.open_assigned}건</>}
                      </td>
                      <td>
                        {me ? <span className="hint">본인 계정</span> : (
                          <div className="uchange">
                            <label htmlFor={`role-${u.id}`} className="sr-only">{u.name} 역할</label>
                            <select id={`role-${u.id}`} value={sel} disabled={saving === u.id}
                              aria-invalid={!!err} aria-describedby={err ? `err-${u.id}` : undefined}
                              onChange={(e) => pick(u.id, e.target.value as Role, u.role)}>
                              {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                            </select>
                            {next && (
                              <>
                                <button type="button" className="btn btn-p" disabled={saving === u.id} onClick={() => apply(u)}>
                                  {saving === u.id ? "적용 중…" : "적용"}
                                </button>
                                <button type="button" className="btn btn-o" disabled={saving === u.id} onClick={() => pick(u.id, u.role, u.role)}>취소</button>
                              </>
                            )}
                          </div>
                        )}
                        {next && !err && <small className="hint ublock">{ROLE_LABEL[u.role]} → {ROLE_LABEL[next]}</small>}
                        {err && <p className="err" id={`err-${u.id}`}>{err}</p>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
            <Pager total={shown.length} page={curPage} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} label="사용자 목록 페이지" />
          </div>

          <h2>변경 이력</h2>
          <div className="panel">
            {changes.length === 0 ? <p className="hint">아직 역할을 바꾼 기록이 없습니다.</p> : (
              <div className="wrap"><table>
                <thead><tr><th>일시</th><th>사용자</th><th>변경</th><th>변경한 사람</th></tr></thead>
                <tbody>{changes.map((c) => (
                  <tr key={c.id}>
                    <td>{new Date(c.created_at).toLocaleString("ko-KR")}</td>
                    <td>{c.user?.name ?? "(삭제된 사용자)"}</td>
                    <td>
                      <span className={`tag ${ROLE_CLASS[c.old_role]}`}>{ROLE_LABEL[c.old_role]}</span>
                      <span aria-hidden="true">→ </span><span className="sr-only">에서 </span>
                      <span className={`tag ${ROLE_CLASS[c.new_role]}`}>{ROLE_LABEL[c.new_role]}</span>
                    </td>
                    <td>{c.actor?.name ?? <span className="hint">SQL Editor</span>}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
            <p className="hint">최근 20건까지 보여 줍니다.</p>
          </div>
        </>
      )}
    </>
  );
}

export default function Users() {
  return <Guard roles={["admin"]}><UsersView /></Guard>;
}
