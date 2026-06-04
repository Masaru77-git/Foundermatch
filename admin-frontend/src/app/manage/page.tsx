"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type Role, type Skill } from "@/lib/api";
import { CrudTable } from "@/components/CrudTable";

export default function ManagePage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([api.listRoles(), api.listSkills()])
      .then(([r, s]) => {
        setRoles(r);
        setSkills(s);
        setError(null);
      })
      .catch(() =>
        setError("Couldn't reach the backend. Make sure it's running on port 8000."),
      );
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Roles &amp; Skills</h1>
        <p className="text-sm text-slate-500">
          Add, rename, and remove the roles and skills users can choose from.
          Names must be unique, and an item in use by a user cannot be deleted.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CrudTable
          title="Roles"
          items={roles}
          onCreate={api.createRole}
          onUpdate={api.updateRole}
          onDelete={api.deleteRole}
          reload={load}
        />
        <CrudTable
          title="Skills"
          items={skills}
          onCreate={api.createSkill}
          onUpdate={api.updateSkill}
          onDelete={api.deleteSkill}
          reload={load}
        />
      </div>
    </div>
  );
}
