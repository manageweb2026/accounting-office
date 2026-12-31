
"use client";

import { useEffect, useState } from "react";

type Client = {
  firstName?: string;
  lastName?: string;
  nif?: string;
  nis?: string;
  na?: string;
  rc?: string;
  code_client?: string;
  contact?: string;
  mobile?: string;
  mobile2?: string;
  email?: string;
  address?: string;
  wilaya?: string;
  tradeName?: string;
  socialReason?: string;
  activity?: string;
  ai?: string;
  bp?: string;
};

type Service = {
  name?: string;
  description?: string;
  direction?: string;
};

type Task = {
  _id: string;

  client: Client | null;
  service: Service | null;

  assiette?: number;
  montant?: number;

  clientPrice?: number;
  employeePrice?: number;

  dueDate?: string | null;
  assignedAt?: string | null;
  createdAt?: string | null;

  notes?: string;
  status?: string;
};

export default function EmployeePage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [takingTask, setTakingTask] = useState<string | null>(null);

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    try {
      setLoading(true);

      const res = await fetch("/api/employee/tasks", {
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.message || "Erreur lors du chargement des tâches");
        return;
      }

      setTasks(data.tasks || []);
    } catch (error) {
      console.error("Erreur chargement tâches:", error);
      alert("Impossible de charger les tâches");
    } finally {
      setLoading(false);
    }
  }

  async function takeTask(id: string) {
    try {
      setTakingTask(id);

      const res = await fetch(
        `/api/employee/tasks/${id}/take`,
        {
          method: "PUT",
        }
      );

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.message || "Impossible de prendre cette tâche");
        return;
      }

      alert("Tâche prise avec succès");

      await loadTasks();
    } catch (error) {
      console.error("Erreur prise de tâche:", error);
      alert("Erreur lors de la prise de tâche");
    } finally {
      setTakingTask(null);
    }
  }

  function display(value: unknown): string {
    if (value === null || value === undefined || value === "") {
      return "-";
    }

    return String(value);
  }

  function formatDate(value?: string | null): string {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("fr-FR");
  }

  function formatNumber(value?: number): string {
    return Number(value ?? 0).toLocaleString("fr-FR");
  }




async function sendTaskToSecretaire(id: string) {
  const confirmed = window.confirm(
    "Voulez-vous vraiment retourner cette tâche à la secrétaire ?"
  );

  if (!confirmed) return;

  try {
    const res = await fetch(
      `/api/employee/tasks/${id}/take`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "return",
        }),
      }
    );

    const data = await res.json();

    if (!res.ok || !data.success) {
      alert(data.message || "Erreur lors du retour de la tâche");
      return;
    }

    // إزالة المهمة مباشرة من القائمة دون Reload
    setTasks((currentTasks) =>
      currentTasks.filter((task) => task._id !== id)
    );

  } catch (error) {
    console.error("Erreur:", error);
    alert("Erreur serveur");
  }
}




  return (
    <div className="p-6">

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">
          Nouvelles tâches
        </h1>

        <button
          onClick={loadTasks}
          disabled={loading}
          className="bg-gray-700 text-white px-4 py-2 rounded hover:bg-gray-800 disabled:opacity-50"
        >
          Actualiser
        </button>
      </div>

      {loading ? (
        <div className="text-center p-8">
          Chargement des tâches...
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-gray-50 border rounded-lg p-8 text-center text-gray-500">
          Aucune nouvelle tâche disponible.
        </div>
      ) : (

        <div className="overflow-x-auto border rounded-lg">

          <table className="min-w-[2200px] w-full border-collapse text-sm">

            <thead className="bg-gray-100 sticky top-0 z-10">

              <tr>
                <th className="border p-3">Code client</th>
                <th className="border p-3">Client</th>
              
                <th className="border p-3">Téléphone</th>
                <th className="border p-3">Mobile</th>
               

                <th className="border p-3">Activité</th>

                <th className="border p-3">Service</th>
                <th className="border p-3">Direction</th>

               

                

                <th className="border p-3">Date de création</th>
                <th className="border p-3">Date limite</th>
               
              

                <th className="border p-3">Action</th>
              </tr>

            </thead>

            <tbody>

              {tasks.map((task) => (

                <tr
                  key={task._id}
                  className="hover:bg-gray-50"
                >

                  <td className="border p-3">
                    {display(task.client?.code_client)}
                  </td>

                  <td className="border p-3 whitespace-nowrap">
                    {task.client
                      ? `${task.client.firstName || ""} ${task.client.lastName || ""}`.trim()
                      : "Client supprimé"}
                  </td>

                 

                 
                  <td className="border p-3">
                    {display(task.client?.contact)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.mobile)}
                  </td>

                 

                 

                  <td className="border p-3">
                    {display(task.client?.activity)}
                  </td>

                  <td className="border p-3">
                    {display(task.service?.name)}
                  </td>

                  <td className="border p-3">
                    {display(task.service?.direction)}
                  </td>

                 
                 

                  <td className="border p-3">
                    {formatDate(task.createdAt)}
                  </td>

                  <td className="border p-3">
                    {formatDate(task.dueDate)}
                  </td>

                 

                 
                

                    
<td className="border p-3 text-center">
  <div className="flex flex-col gap-2">

    <button
      type="button"
      onClick={() => takeTask(task._id)}
      className="bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700"
    >
      Prendre
    </button>

    <button
      type="button"
      onClick={() => sendTaskToSecretaire(task._id)}
      className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700"
    >
      Envoyer à secrétaire
    </button>

  </div>
</td>


                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

    </div>
  );
}
