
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

function display(value?: string | number | null): string {
  if (value === undefined || value === null || value === "") {
    return "-";
  }
  return String(value);
}

function formatNumber(value?: number | null): string {
  if (value === undefined || value === null) return "-";

  return new Intl.NumberFormat("fr-FR").format(value);
}

function formatDate(value?: string | null): string {
  if (!value) return "-";

  const date = new Date(value);

  if (isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("fr-FR");
}

export default function MyTasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    try {
      setLoading(true);

      const res = await fetch("/api/employee/my_tasks", {
        credentials: "include",
      });

      const data = await res.json();

      if (data.success) {
        setTasks(data.tasks || []);
      }
    } catch (error) {
      console.error("Erreur lors du chargement des tâches:", error);
    } finally {
      setLoading(false);
    }
  }

  // Retourner la tâche à la secrétaire
  async function sendTaskToSecretaire(id: string) {
    const confirmed = window.confirm(
      "Voulez-vous vraiment retourner cette tâche à la secrétaire ?"
    );

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/employee/tasks/${id}/take`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "return",
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.message || "Erreur lors du retour de la tâche");
        return;
      }

      // Supprimer immédiatement la tâche de la liste
      setTasks((currentTasks) =>
        currentTasks.filter((task) => task._id !== id)
      );

    } catch (error) {
      console.error("Erreur:", error);
      alert("Erreur serveur");
    }
  }

  // Terminer la tâche
  async function terminerTask(id: string) {
    const confirmed = window.confirm(
      "Voulez-vous vraiment terminer cette tâche ?"
    );

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/employee/tasks/${id}/complete`, {
        method: "PATCH",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.message || "Erreur lors de la clôture de la tâche");
        return;
      }

      // Supprimer immédiatement la tâche de la liste
      setTasks((currentTasks) =>
        currentTasks.filter((task) => task._id !== id)
      );

      alert("Tâche terminée avec succès");

    } catch (error) {
      console.error("Erreur lors de la clôture:", error);
      alert("Erreur de connexion au serveur");
    }
  }

  return (
    <div className="p-6">

      <h1 className="text-3xl font-bold mb-6">
        Mes tâches
      </h1>

      {loading ? (
        <p className="text-gray-500 text-center p-6">
          Chargement des tâches...
        </p>
      ) : (
        <div className="w-full overflow-x-auto border rounded-lg">

          <table className="min-w-max w-full border-collapse text-sm">

            <thead className="bg-gray-100 sticky top-0 z-10">

              <tr>
                <th className="border p-3">Code client</th>
                <th className="border p-3">Client</th>
                <th className="border p-3">NIF</th>
                <th className="border p-3">NIS</th>
                <th className="border p-3">NA</th>
                <th className="border p-3">RC</th>
                <th className="border p-3">AI</th>
                <th className="border p-3">BP</th>

                <th className="border p-3">Téléphone</th>
                <th className="border p-3">Mobile</th>
                <th className="border p-3">Mobile 2</th>
                <th className="border p-3">E-mail</th>
                <th className="border p-3">Adresse</th>
                <th className="border p-3">Wilaya</th>

                <th className="border p-3">Nom commercial</th>
                <th className="border p-3">Raison sociale</th>
                <th className="border p-3">Activité</th>

                <th className="border p-3">Service</th>
                <th className="border p-3">Direction</th>

                <th className="border p-3">Assiette</th>
                <th className="border p-3">Montant</th>

                <th className="border p-3">Prix client</th>
                <th className="border p-3">Prix employé</th>

                <th className="border p-3">Date de création</th>
                <th className="border p-3">Date limite</th>
                <th className="border p-3">Date de travail</th>

                <th className="border p-3">Notes</th>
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
                    {display(task.client?.nif)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.nis)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.na)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.rc)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.ai)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.bp)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.contact)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.mobile)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.mobile2)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.email)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.address)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.wilaya)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.tradeName)}
                  </td>

                  <td className="border p-3">
                    {display(task.client?.socialReason)}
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

                  <td className="border p-3 font-semibold">
                    {formatNumber(task.assiette)}
                  </td>

                  <td className="border p-3 font-semibold">
                    {formatNumber(task.montant)}
                  </td>

                  <td className="border p-3">
                    {formatNumber(task.clientPrice)}
                  </td>

                  <td className="border p-3">
                    {formatNumber(task.employeePrice)}
                  </td>

                  <td className="border p-3 whitespace-nowrap">
                    {formatDate(task.createdAt)}
                  </td>

                  <td className="border p-3 whitespace-nowrap">
                    {formatDate(task.dueDate)}
                  </td>

                  <td className="border p-3 whitespace-nowrap">
                    {formatDate(task.assignedAt)}
                  </td>

                  <td className="border p-3">
                    {display(task.notes)}
                  </td>

                  {/* Actions */}
                  <td className="border p-2">
                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        onClick={() =>
                          sendTaskToSecretaire(task._id)
                        }
                        className="bg-green-600 text-white px-2 py-1 text-xs rounded-md hover:bg-green-700 whitespace-nowrap"
                      >
                        Envoyer à secrétaire
                      </button>

                      <button
                        type="button"
                        onClick={() => terminerTask(task._id)}
                        className="bg-blue-600 text-white px-2 py-1 text-xs rounded-md hover:bg-blue-700 whitespace-nowrap"
                      >
                        Terminer
                      </button>

                    </div>
                  </td>

                </tr>

              ))}

              {tasks.length === 0 && (
                <tr>
                  <td
                    colSpan={28}
                    className="text-center p-6 text-gray-500"
                  >
                    Aucune tâche en cours.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>
      )}

    </div>
  );
}
