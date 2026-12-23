import { redirect } from "next/navigation";
import { MemberInviteForm } from "@/components/member-invite-form";
import { MemberRoleForm } from "@/components/member-role-form";
import { requireCurrentProfile } from "@/lib/auth";

export default async function MembersPage() {
  const current = await requireCurrentProfile();
  if (current.profile.role !== "admin") {
    redirect("/dashboard");
  }

  const { data: members, error } = await current.supabase
    .from("profiles")
    .select("id, email, display_name, role, created_at")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Could not load team members: ${error.message}`);
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
          Admin settings
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#173a32]">
          Your media team
        </h1>
        <p className="mt-2 max-w-2xl leading-7 text-[#69746d]">
          Invite people to Herald AI and choose who can manage the church
          settings. Members can create and manage team content.
        </p>
      </div>

      <MemberInviteForm />

      <section className="mt-8 overflow-hidden rounded-2xl border border-[#e4e3dc] bg-white shadow-sm">
        <div className="border-b border-[#ecebe5] px-5 py-4 sm:px-6">
          <h2 className="font-semibold text-[#173a32]">Team members</h2>
          <p className="mt-1 text-sm text-[#78827b]">
            {members.length} {members.length === 1 ? "person" : "people"} with
            access
          </p>
        </div>
        <ul className="divide-y divide-[#efeee9]">
          {members.map((member) => (
            <li
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              key={member.id}
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[#273831]">
                  {member.display_name || member.email}
                  {member.id === current.user.id && (
                    <span className="ml-2 text-xs font-normal text-[#78827b]">
                      (you)
                    </span>
                  )}
                </p>
                <p className="mt-1 truncate text-sm text-[#78827b]">
                  {member.email}
                </p>
              </div>
              <MemberRoleForm
                memberId={member.id}
                currentRole={member.role}
                isCurrentUser={member.id === current.user.id}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
