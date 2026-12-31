
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type Task = {
  _id: string;

  client?: {
    firstName?: string;
    lastName?: string;
  } | null;

  isTemporaryClient?: boolean;

  temporaryClient?: {
    firstName?: string;
    lastName?: string;
  };

  service?: {
    name?: string;
    Prix_Agent?: number;
  } | null;

  dueDate?: string;
  status: string;
};

export default function TasksByStatusPage() {
  const params = useParams<{ status: string }>();
  const router = useRouter();

  const status = params.status ?? "";

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!status) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadTasks() {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(
          `/api/employee/report/${encodeURIComponent(status)}`,
          {
            credentials: "include",
            cache: "no-store",
          }
        );

        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(
            data.message || "Erreur lors du chargement des tâches."
          );
        }

        if (!cancelled) {
          setTasks(data.tasks || []);
        }
      } catch (err) {
        if (!cancelled) {
          setTasks([]);
          setError(
            err instanceof Error
              ? err.message
              : "Erreur lors du chargement."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadTasks();

    return () => {
      cancelled = true;
    };
  }, [status]);

  function getTitle() {
    switch (status) {
      case "nouvelle":
        return "Nouvelles tâches";

      case "en_cours":
        return "Tâches en cours";

      case "terminee":
        return "Tâches terminées";

      case "annulee":
        return "Tâches annulées";

      default:
        return "Tâches";
    }
  }

  function getClientName(task: Task) {
    if (task.isTemporaryClient) {
      return (
        `${task.temporaryClient?.firstName || ""} ${
          task.temporaryClient?.lastName || ""
        }`.trim() || "Client temporaire"
      );
    }

    if (task.client) {
      return (
        `${task.client.firstName || ""} ${
          task.client.lastName || ""
        }`.trim() || "Client"
      );
    }

    return "Client supprimé";
  }

  function formatPrice(price?: number) {
    return (price ?? 0).toLocaleString("fr-FR");
  }

  function formatDate(date?: string) {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) return "-";

    return parsedDate.toLocaleDateString("fr-FR");
  }

  function getStatusLabel(value: string) {
    switch (value) {
      case "nouvelle":
        return "Nouvelle";

      case "en_cours":
        return "En cours";

      case "terminee":
        return "Terminée";

      case "annulee":
        return "Annulée";

      default:
        return value;
    }
  }

  // مجموع Prix_Agent لجميع المهام
  const totalPrice = tasks.reduce((total, task) => {
    return total + (Number(task.service?.Prix_Agent) || 0);
  }, 0);

  return (
    <div className="p-6 space-y-6">

      {/* En-tête */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-2xl md:text-3xl font-bold">
          {getTitle()}
        </h1>

        <Button
          variant="outline"
          onClick={() => router.back()}
        >
          ← Retour
        </Button>
      </div>

      {/* Résumé */}
      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
            <p className="text-sm text-gray-600">
              Nombre total de tâches
            </p>

            <p className="text-2xl font-bold text-blue-800 mt-2">
              {tasks.length}
            </p>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-5">
            <p className="text-sm text-gray-600">
              Total Prix Agent
            </p>

            <p className="text-2xl font-bold text-green-700 mt-2">
              {formatPrice(totalPrice)} DA
            </p>
          </div>

        </div>
      )}

      {/* Chargement */}
      {loading && (
        <div className="text-center p-8 text-gray-500">
          Chargement des tâches...
        </div>
      )}

      {/* Erreur */}
      {!loading && error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg">
          {error}
        </div>
      )}

      {/* Tableau */}
      {!loading && !error && (
        <div className="overflow-x-auto border rounded-lg">

          <table className="w-full min-w-[750px] border-collapse text-sm">

            <thead className="bg-gray-100">

              <tr>
                <th className="border p-3">Client</th>

                <th className="border p-3">Service</th>

                <th className="border p-3">Prix Agent</th>

                <th className="border p-3">Date limite</th>

                <th className="border p-3">Statut</th>
              </tr>

            </thead>

            <tbody>

              {tasks.map((task) => (

                <tr
                  key={task._id}
                  className="hover:bg-gray-50"
                >

                  <td className="border p-3">
                    {getClientName(task)}
                  </td>

                  <td className="border p-3">
                    {task.service?.name || "-"}
                  </td>

                  <td className="border p-3 text-right font-semibold">
                    {formatPrice(task.service?.Prix_Agent)} DA
                  </td>

                  <td className="border p-3 text-center">
                    {formatDate(task.dueDate)}
                  </td>

                  <td className="border p-3 text-center">
                    {getStatusLabel(task.status)}
                  </td>

                </tr>

              ))}

              {tasks.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="text-center p-6 text-gray-500"
                  >
                    Aucune tâche trouvée.
                  </td>
                </tr>
              )}

            </tbody>

            {/* Total */}
            {tasks.length > 0 && (
              <tfoot className="bg-gray-100 font-bold">
                <tr>
                  <td
                    colSpan={2}
                    className="border p-3 text-right"
                  >
                    Total :
                  </td>

                  <td className="border p-3 text-right text-green-700">
                    {formatPrice(totalPrice)} DA
                  </td>

                  <td colSpan={2} className="border p-3" />
                </tr>
              </tfoot>
            )}

          </table>
        </div>
      )}

    </div>
  );
}
