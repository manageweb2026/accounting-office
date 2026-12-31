"use client";

import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Task = {
  _id: string;

 client: {
  _id: string;
  firstName: string;
  lastName: string;
} | null;

isTemporaryClient?: boolean;

temporaryClient?: {
  firstName: string;
  lastName: string;
} | null;

 service: {
  _id: string;
  name: string;
} | null;

  employee: {
    _id: string;
    firstName: string;
    lastName: string;
  } | null;

   assiette: number;
  montant: number;

  paymentMethod?: {
  _id: string;
  name: string;
} | string | null;


  sentToEmployee?: boolean;

  status: string;

  dueDate: string;

  createdAt?: string;
};


type ClientOption = {
  _id: string;
  firstName: string;
  lastName: string;
};

type ServiceOption = {
  _id: string;
  name: string;
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);

  const [open, setOpen] = useState(false);

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

const [editForm, setEditForm] = useState({
  client: "",
  temporaryFirstName: "",
  temporaryLastName: "",
  service: "",
  assiette: 0,
  montant: 0,
  paymentMethod: "",
  dueDate: "",
});

const [saving, setSaving] = useState(false);

  // Section affichée par le secrétaire
  const [activeSection, setActiveSection] = useState<
    "nouvelle" | "en_cours" | "terminee" | "annulee"
  >("nouvelle");

  // Mois sélectionné pour les services terminés
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().getMonth() + 1
  );

  // Année sélectionnée
  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear()
  );

 const [paymentMethods, setPaymentMethods] = useState<
  { _id: string; name: string; isActive?: boolean }[]
>([]);

// إنشاء مهمة جديدة
const [newTaskOpen, setNewTaskOpen] = useState(false);

const [clients, setClients] = useState<ClientOption[]>([]);
const [services, setServices] = useState<ServiceOption[]>([]);

const [clientType, setClientType] = useState<
  "existant" | "temporaire"
>("existant");

const [newTaskForm, setNewTaskForm] = useState({
  client: "",
  service: "",
  dueDate: "",
  paymentMethod: "",
  temporaryFirstName: "",
  temporaryLastName: "",
  assiette: 0,
  montant: 0,
});

const [creatingTask, setCreatingTask] = useState(false);


  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // ==========================================
  // Chargement des tâches
  // ==========================================

useEffect(() => {
  loadTasks();
  loadPaymentMethods();
  loadClients();
  loadServices();
}, []);

  async function loadPaymentMethods() {
  try {
    const res = await fetch("/api/payment-methods");
    const data = await res.json();

    if (data.success) {
      setPaymentMethods(data.paymentMethods);
    }
  } catch (error) {
    console.error("Erreur chargement modes de paiement:", error);
  }
}


const loadClients = async () => {
  try {
    const res = await fetch("/api/clients");
    const data = await res.json();

    if (data.success) {
      setClients(data.clients);
    }
  } catch (error) {
    console.error("Erreur lors du chargement des clients:", error);
  }
};

const loadServices = async () => {
  try {
    const res = await fetch("/api/services");
    const data = await res.json();

    if (data.success) {
      setServices(data.services);
    }
  } catch (error) {
    console.error("Erreur lors du chargement des services:", error);
  }
};

  // ==========================================
  // Modification de la tâche
  // ==========================================
function handleEdit(task: Task) {
  setSelectedTask(task);

  setEditForm({
    client: task.client?._id || "",

    temporaryFirstName:
      task.temporaryClient?.firstName || "",

    temporaryLastName:
      task.temporaryClient?.lastName || "",

    service: task.service?._id || "",

    assiette: task.assiette ?? 0,

    montant: task.montant ?? 0,

    paymentMethod:
      typeof task.paymentMethod === "object" &&
      task.paymentMethod !== null
        ? task.paymentMethod._id
        : task.paymentMethod || "",

    dueDate: task.dueDate
      ? new Date(task.dueDate).toISOString().split("T")[0]
      : "",
  });

  setOpen(true);
}


async function handleUpdateTask(e: React.FormEvent) {
  e.preventDefault();

  if (!selectedTask) return;

  const isTemporaryClient = selectedTask.isTemporaryClient === true;

  // التحقق من العميل
  if (isTemporaryClient) {
    if (
      !editForm.temporaryFirstName.trim() ||
      !editForm.temporaryLastName.trim()
    ) {
      alert("Veuillez saisir le nom et le prénom du client temporaire.");
      return;
    }
  } else if (!editForm.client) {
    alert("Veuillez sélectionner un client.");
    return;
  }

  // التحقق من الخدمة
  if (!editForm.service) {
    alert("Veuillez sélectionner un service.");
    return;
  }

  // التحقق من طريقة الدفع
  if (!editForm.paymentMethod) {
    alert("Veuillez sélectionner un mode de paiement.");
    return;
  }

  // التحقق من التاريخ
  if (!editForm.dueDate) {
    alert("Veuillez sélectionner une date limite.");
    return;
  }

  const assiette = Number(editForm.assiette);
  const montant = Number(editForm.montant);

  if (!Number.isFinite(assiette) || assiette < 0) {
    alert("Veuillez saisir une assiette valide.");
    return;
  }

  if (!Number.isFinite(montant) || montant < 0) {
    alert("Veuillez saisir un montant valide.");
    return;
  }

  try {
    setSaving(true);

    const res = await fetch(`/api/tasks/${selectedTask._id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client: isTemporaryClient ? null : editForm.client,
        service: editForm.service,
        assiette,
        montant,
        dueDate: editForm.dueDate,
        paymentMethod: editForm.paymentMethod,

        isTemporaryClient,

        temporaryClient: isTemporaryClient
          ? {
              firstName: editForm.temporaryFirstName.trim(),
              lastName: editForm.temporaryLastName.trim(),
            }
          : undefined,
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      alert(data.message || "Erreur lors de la modification.");
      return;
    }

    alert("La tâche a été modifiée avec succès.");

    setOpen(false);
    setSelectedTask(null);

    await loadTasks();

  } catch (error) {
    console.error("Erreur modification:", error);
    alert("Erreur serveur.");
  } finally {
    setSaving(false);
  }
}


  // ==========================================
  // Annulation de la tâche
  // ==========================================

  function handleCancel(taskId: string) {
    setSelectedTaskId(taskId);
    setConfirmOpen(true);
  }

  async function confirmCancel() {
    if (!selectedTaskId) return;

    try {
      console.log("DELETE task:", selectedTaskId);

      const res = await fetch(`/api/tasks/${selectedTaskId}`, {
        method: "DELETE",
      });

      console.log("DELETE status:", res.status);

      const data = await res.json();

      console.log("DELETE response:", data);

      if (!res.ok || !data.success) {
        alert(data.message || "Erreur lors de l'annulation");
        return;
      }

      setConfirmOpen(false);
      setSelectedTaskId(null);

      await loadTasks();

      // Après annulation, afficher directement l'onglet Annulées
      setActiveSection("annulee");
    } catch (error) {
      console.error("Erreur DELETE:", error);
      alert("Erreur serveur");
    }
  }

  const handleCreateTask = async () => {
  // التحقق من اختيار الخدمة
  if (!newTaskForm.service) {
    alert("Veuillez sélectionner un service.");
    return;
  }

  // التحقق من العميل إذا كان موجوداً
  if (clientType === "existant" && !newTaskForm.client) {
    alert("Veuillez sélectionner un client.");
    return;
  }

  if (!newTaskForm.dueDate) {
    alert("Veuillez sélectionner une date limite.");
    return;
  }

  if (!newTaskForm.paymentMethod) {
    alert("Veuillez sélectionner un mode de paiement.");
    return;
  }


 
  try {
    setCreatingTask(true);

    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client:
          clientType === "existant"
            ? newTaskForm.client
            : null,

        isTemporaryClient: clientType === "temporaire",

         temporaryClient:
    clientType === "temporaire"
      ? {
          firstName: newTaskForm.temporaryFirstName.trim(),
          lastName: newTaskForm.temporaryLastName.trim(),
        }
      : null,

        service: newTaskForm.service,
        dueDate: newTaskForm.dueDate,
        paymentMethod: newTaskForm.paymentMethod,

         assiette: Number(newTaskForm.assiette),
  montant: Number(newTaskForm.montant),
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      alert(data.message || "Erreur lors de la création de la tâche.");
      return;
    }

    // إغلاق النافذة وإعادة ضبط الحقول
    setNewTaskOpen(false);

    setNewTaskForm({
  client: "",
  service: "",
  dueDate: "",
  paymentMethod: "",
  temporaryFirstName: "",
  temporaryLastName: "",
  assiette: 0,
  montant: 0,
});

    setClientType("existant");

    // تحديث قائمة المهام والانتقال إلى المهام الجديدة
    await loadTasks();
    setActiveSection("nouvelle");

    alert("Tâche créée avec succès.");

  } catch (error) {
    console.error("Erreur lors de la création:", error);
    alert("Une erreur est survenue lors de la création.");
  } finally {
    setCreatingTask(false);
  }
};

  // ==========================================
  // Réactivation de la tâche annulée
  // ==========================================

  async function handleReactivate(taskId: string) {
    try {
      console.log("🔄 Réactivation:", taskId);

      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reactivate: true,
        }),
      });

      console.log("🔄 Status:", res.status);

      const data = await res.json();

      console.log("🔄 Response:", data);

      if (!res.ok || !data.success) {
        alert(data.message || "Erreur lors de la réactivation");
        return;
      }

      alert("Tâche réactivée avec succès");

      await loadTasks();

      // Après réactivation, retourner à l'onglet Nouvelles
      setActiveSection("nouvelle");
    } catch (error) {
      console.error("❌ Erreur réactivation:", error);
      alert("Erreur serveur");
    }
  }



  // ==========================================
  // Envoyer la tâche à l'employé
  // ==========================================


async function sendTaskToEmployee(taskId: string) {
  try {
    const res = await fetch(`/api/tasks/${taskId}/send`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      alert(data.message || "Erreur lors de l'envoi à l'employé");
      return;
    }

    alert("La tâche a été envoyée à l'employé avec succès");
    await loadTasks();
  } catch (error) {
    console.error("Erreur sendTaskToEmployee:", error);
    alert("Erreur lors de l'envoi à l'employé");
  }
}

async function sendTaskToSecretaire(id: string) {
  try {
    const confirmed = window.confirm(
      "Voulez-vous vraiment retourner cette tâche à la secrétaire ?"
    );

    if (!confirmed) return;

    const res = await fetch(
      `/api/employee/tasks/${id}/send-to-secretaire`,
      {
        method: "PUT",
      }
    );

    const data = await res.json();

    if (!res.ok || !data.success) {
      alert(data.message || "Erreur lors du retour de la tâche");
      return;
    }

    alert("Tâche envoyée à la secrétaire avec succès");

    await loadTasks();

  } catch (error) {
    console.error(error);
    alert("Erreur serveur");
  }
}



  // ==========================================
  // Charger les tâches
  // ==========================================

  async function loadTasks() {
    try {
      const res = await fetch("/api/tasks");

      const data = await res.json();

      if (data.success) {
        setTasks(data.tasks);
      }
    } catch (error) {
      console.error("Erreur lors du chargement des tâches:", error);
    }
  }

  // ==========================================
  // Tâches à afficher selon la section
  // ==========================================

  const filteredTasks = tasks.filter((task) => {
    // Nouvelles
    if (activeSection === "nouvelle") {
      return task.status === "nouvelle" && !task.employee;
    }

    // En cours
    if (activeSection === "en_cours") {
      return (
        task.status === "en_cours" ||
        (task.employee &&
          task.status !== "terminee" &&
          task.status !== "annulee")
      );
    }

    // Terminées
    if (activeSection === "terminee") {
  return task.status === "terminee";
}

    // Annulées
    if (activeSection === "annulee") {
      return task.status === "annulee";
    }

    return false;
  });

  // ==========================================
  // Compteurs
  // ==========================================

  const newTasksCount = tasks.filter(
    (task) => task.status === "nouvelle" && !task.employee
  ).length;

  const inProgressTasksCount = tasks.filter(
    (task) =>
      task.status === "en_cours" ||
      (task.employee &&
        task.status !== "terminee" &&
        task.status !== "annulee")
  ).length;

  const completedTasksCount = tasks.filter(
    (task) => task.status === "terminee"
  ).length;

  const cancelledTasksCount = tasks.filter(
    (task) => task.status === "annulee"
  ).length;

  return (
    <div className="p-6">
      {/* ======================================
          Titre
      ====================================== */}

      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">
          Gestion des tâches
        </h1>

        {/* ====================================
            Dialog création tâche
        ==================================== */}

        <button
  onClick={() => setNewTaskOpen(true)}
  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition"
>
  + Nouvelle tâche
</button>

   
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">

    <DialogHeader>
      <DialogTitle className="text-xl font-bold">
        Modifier la tâche
      </DialogTitle>
    </DialogHeader>

    {selectedTask && (
      <form onSubmit={handleUpdateTask} className="space-y-5 mt-4">

        {/* Client */}
       
{/* Client */}
<div>
  <label className="block text-sm font-medium mb-2">
    Client
  </label>

  {selectedTask.isTemporaryClient ? (
    <div className="space-y-3">

      <div>
        <label className="block text-sm mb-1">
          Nom du client
        </label>

        <input
          type="text"
          value={editForm.temporaryFirstName}
          onChange={(e) =>
            setEditForm((prev) => ({
              ...prev,
              temporaryFirstName: e.target.value,
            }))
          }
          required
          placeholder="Nom"
          className="w-full border rounded-lg p-2"
        />
      </div>

      <div>
        <label className="block text-sm mb-1">
          Prénom du client
        </label>

        <input
          type="text"
          value={editForm.temporaryLastName}
          onChange={(e) =>
            setEditForm((prev) => ({
              ...prev,
              temporaryLastName: e.target.value,
            }))
          }
          required
          placeholder="Prénom"
          className="w-full border rounded-lg p-2"
        />
      </div>

      <p className="text-xs text-gray-500">
        Client temporaire
      </p>

    </div>
  ) : (
    <select
      value={editForm.client}
      onChange={(e) =>
        setEditForm((prev) => ({
          ...prev,
          client: e.target.value,
        }))
      }
      required
      className="w-full border rounded-lg p-2 bg-white"
    >
      <option value="">Sélectionner un client</option>

      {clients.map((client) => (
        <option key={client._id} value={client._id}>
          {client.firstName} {client.lastName}
        </option>
      ))}
    </select>
  )}
</div>


        {/* Service */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Service
          </label>

          <select
            value={editForm.service}
            onChange={(e) =>
              setEditForm((prev) => ({
                ...prev,
                service: e.target.value,
              }))
            }
            required
            className="w-full border rounded-lg p-2 bg-white"
          >
            <option value="">Sélectionner un service</option>

            {services.map((service) => (
              <option key={service._id} value={service._id}>
                {service.name}
              </option>
            ))}
          </select>
        </div>

        {/* Assiette */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Assiette (DA)
          </label>

          <input
            type="number"
            min="0"
            step="any"
            value={editForm.assiette}
            onChange={(e) =>
              setEditForm((prev) => ({
                ...prev,
                assiette: Number(e.target.value),
              }))
            }
            className="w-full border rounded-lg p-2"
          />
        </div>

        {/* Montant */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Montant (DA)
          </label>

          <input
            type="number"
            min="0"
            step="any"
            value={editForm.montant}
            onChange={(e) =>
              setEditForm((prev) => ({
                ...prev,
                montant: Number(e.target.value),
              }))
            }
            className="w-full border rounded-lg p-2"
          />
        </div>

        {/* Date limite */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Date limite
          </label>

          <input
            type="date"
            value={editForm.dueDate}
            onChange={(e) =>
              setEditForm((prev) => ({
                ...prev,
                dueDate: e.target.value,
              }))
            }
            required
            className="w-full border rounded-lg p-2"
          />
        </div>

        {/* Mode de paiement */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Méthode de paiement
          </label>

          <select
            value={editForm.paymentMethod}
            onChange={(e) =>
              setEditForm((prev) => ({
                ...prev,
                paymentMethod: e.target.value,
              }))
            }
            required
            className="w-full border rounded-lg p-2 bg-white"
          >
            <option value="">
              Sélectionner un mode de paiement
            </option>

            {paymentMethods.map((method) => (
              <option key={method._id} value={method._id}>
                {method.name}
              </option>
            ))}
          </select>
        </div>

        {/* Boutons */}
        <div className="flex justify-end gap-3 pt-4">

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-4 py-2 border rounded-lg hover:bg-gray-100"
          >
            Annuler
          </button>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {saving
              ? "Enregistrement..."
              : "Enregistrer les modifications"}
          </button>

        </div>

      </form>
    )}

  </DialogContent>
</Dialog>


<Dialog open={newTaskOpen} onOpenChange={setNewTaskOpen}>
  <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">

    <DialogHeader>
      <DialogTitle className="text-xl font-bold">
        Nouvelle tâche
      </DialogTitle>
    </DialogHeader>

    <div className="space-y-4 py-3">

      {/* Type de client */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Type de client
        </label>

        <select
          value={clientType}
          onChange={(e) =>
            setClientType(e.target.value as "existant" | "temporaire")
          }
          className="w-full border rounded-lg p-2.5 bg-white"
        >
          <option value="existant">Client existant</option>
          <option value="temporaire">Client temporaire</option>
        </select>
      </div>

      {clientType === "temporaire" && (
  <div className="grid grid-cols-2 gap-3">
    <div>
      <label>Nom du client</label>
      <input
        type="text"
        value={newTaskForm.temporaryLastName}
        onChange={(e) =>
          setNewTaskForm({
            ...newTaskForm,
            temporaryLastName: e.target.value,
          })
        }
        placeholder="Nom"
        className="w-full rounded-lg border p-2"
      />
    </div>

    <div>
      <label>Prénom du client</label>
      <input
        type="text"
        value={newTaskForm.temporaryFirstName}
        onChange={(e) =>
          setNewTaskForm({
            ...newTaskForm,
            temporaryFirstName: e.target.value,
          })
        }
        placeholder="Prénom"
        className="w-full rounded-lg border p-2"
      />
    </div>
  </div>
)}

      {/* Client existant */}
      {clientType === "existant" && (
        <div>
          <label className="block text-sm font-medium mb-2">
            Client
          </label>

          <select
            value={newTaskForm.client}
            onChange={(e) =>
              setNewTaskForm({
                ...newTaskForm,
                client: e.target.value,
              })
            }
            className="w-full border rounded-lg p-2.5 bg-white"
          >
            <option value="">Sélectionner un client</option>

            {clients.map((client) => (
              <option key={client._id} value={client._id}>
                {client.firstName} {client.lastName}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Service */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Service
        </label>

        <select
          value={newTaskForm.service}
          onChange={(e) =>
            setNewTaskForm({
              ...newTaskForm,
              service: e.target.value,
            })
          }
          className="w-full border rounded-lg p-2.5 bg-white"
        >
          <option value="">Sélectionner un service</option>

          {services.map((service) => (
            <option key={service._id} value={service._id}>
              {service.name}
            </option>
          ))}
        </select>
      </div>

     {/* Assiette */}
<div>
  <label className="block text-sm font-medium mb-2">
    Assiette (DA)
  </label>

  <input
    type="number"
    min="0"
    step="any"
    value={newTaskForm.assiette}
    onChange={(e) =>
      setNewTaskForm({
        ...newTaskForm,
        assiette: Number(e.target.value),
      })
    }
    className="w-full border rounded-lg p-2"
  />
</div>

{/* Montant */}
<div>
  <label className="block text-sm font-medium mb-2">
    Montant (DA)
  </label>

  <input
    type="number"
    min="0"
    step="any"
    value={newTaskForm.montant}
    onChange={(e) =>
      setNewTaskForm({
        ...newTaskForm,
        montant: Number(e.target.value),
      })
    }
    className="w-full border rounded-lg p-2"
  />
</div>


      {/* Date limite */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Date limite
        </label>

        <input
          type="date"
          value={newTaskForm.dueDate}
          onChange={(e) =>
            setNewTaskForm({
              ...newTaskForm,
              dueDate: e.target.value,
            })
          }
          className="w-full border rounded-lg p-2.5"
        />
      </div>

      {/* Mode de paiement */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Mode de paiement
        </label>

        <select
          value={newTaskForm.paymentMethod}
          onChange={(e) =>
            setNewTaskForm({
              ...newTaskForm,
              paymentMethod: e.target.value,
            })
          }
          className="w-full border rounded-lg p-2.5 bg-white"
        >
          <option value="">Sélectionner un mode de paiement</option>

          {paymentMethods
            .filter((method) => method.isActive === true)
            .map((method) => (
              <option key={method._id} value={method._id}>
                {method.name}
              </option>
            ))}
        </select>
      </div>

    </div>

    {/* Buttons */}
    <div className="flex justify-end gap-3 pt-3 border-t">

      <button
        type="button"
        onClick={() => setNewTaskOpen(false)}
        className="px-4 py-2 border rounded-lg hover:bg-gray-100"
        disabled={creatingTask}
      >
        Annuler
      </button>

      <button
        type="button"
        onClick={handleCreateTask}
        disabled={creatingTask}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
      >
        {creatingTask ? "Création..." : "Créer la tâche"}
      </button>

    </div>

  </DialogContent>
</Dialog>
      </div>

      {/* ======================================
          Dialog confirmation annulation
      ====================================== */}

      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Annuler la tâche
            </DialogTitle>
          </DialogHeader>

          <div className="py-4">
            <p className="text-gray-600">
              Voulez-vous vraiment annuler cette tâche ?
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              className="px-4 py-2 border rounded"
              onClick={() => {
                setConfirmOpen(false);
                setSelectedTaskId(null);
              }}
            >
              Non
            </button>

            <button
              type="button"
              className="px-4 py-2 bg-red-500 text-white rounded"
              onClick={confirmCancel}
            >
              Oui, annuler
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ======================================
          Sections des tâches
      ====================================== */}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {/* Nouvelles */}
        <button
          type="button"
          onClick={() => setActiveSection("nouvelle")}
          className={`p-4 rounded-lg border text-center transition ${
            activeSection === "nouvelle"
              ? "bg-blue-600 text-white"
              : "bg-white hover:bg-gray-100"
          }`}
        >
          <div className="text-lg font-semibold">
            🆕 Nouvelles
          </div>

          <div className="text-2xl font-bold mt-1">
            {newTasksCount}
          </div>
        </button>

        {/* En cours */}
        <button
          type="button"
          onClick={() => setActiveSection("en_cours")}
          className={`p-4 rounded-lg border text-center transition ${
            activeSection === "en_cours"
              ? "bg-orange-500 text-white"
              : "bg-white hover:bg-gray-100"
          }`}
        >
          <div className="text-lg font-semibold">
            🔄 En cours
          </div>

          <div className="text-2xl font-bold mt-1">
            {inProgressTasksCount}
          </div>
        </button>

        {/* Terminées */}
        <button
          type="button"
          onClick={() => setActiveSection("terminee")}
          className={`p-4 rounded-lg border text-center transition ${
            activeSection === "terminee"
              ? "bg-green-600 text-white"
              : "bg-white hover:bg-gray-100"
          }`}
        >
          <div className="text-lg font-semibold">
            ✅ Terminées
          </div>

          <div className="text-2xl font-bold mt-1">
            {completedTasksCount}
          </div>
        </button>

        {/* Annulées */}
        <button
          type="button"
          onClick={() => setActiveSection("annulee")}
          className={`p-4 rounded-lg border text-center transition ${
            activeSection === "annulee"
              ? "bg-red-600 text-white"
              : "bg-white hover:bg-gray-100"
          }`}
        >

          
          <div className="text-lg font-semibold">
            ❌ Annulées
          </div>

          <div className="text-2xl font-bold mt-1">
            {cancelledTasksCount}
          </div>
        </button>
      </div>

      {/* ======================================
          Filtres mois / année pour terminées
      ====================================== */}

      {activeSection === "terminee" && (
        <div className="flex items-center gap-3 mb-4">
          <label className="font-medium">
            Mois :
          </label>

          <select
            value={selectedMonth}
            onChange={(e) =>
              setSelectedMonth(Number(e.target.value))
            }
            className="border rounded-md px-3 py-2 bg-white"
          >
            <option value={1}>Janvier</option>
            <option value={2}>Février</option>
            <option value={3}>Mars</option>
            <option value={4}>Avril</option>
            <option value={5}>Mai</option>
            <option value={6}>Juin</option>
            <option value={7}>Juillet</option>
            <option value={8}>Août</option>
            <option value={9}>Septembre</option>
            <option value={10}>Octobre</option>
            <option value={11}>Novembre</option>
            <option value={12}>Décembre</option>
          </select>

          <select
            value={selectedYear}
            onChange={(e) =>
              setSelectedYear(Number(e.target.value))
            }
            className="border rounded-md px-3 py-2 bg-white"
          >
            {Array.from(
              { length: 5 },
              (_, index) =>
                new Date().getFullYear() - index
            ).map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ======================================
          Tableau des tâches
      ====================================== */}

      <table className="w-full border">
       <thead className="bg-gray-100">
  <tr>
    <th className="border p-3">Client</th>
    <th className="border p-3">Service</th>
    <th className="border p-3">Assiette</th>
    <th className="border p-3">Montant</th>
    <th className="border p-3">Date de création</th>
    <th className="border p-3">Date limite</th>
    <th className="border p-3">Mode de paiement</th>
    <th className="border p-3">Actions</th>
  </tr>
</thead>

       <tbody>
  {filteredTasks.length === 0 ? (
    <tr>
      <td
        colSpan={9}
        className="border p-6 text-center text-gray-500"
      >
        Aucune tâche dans cette section
      </td>
    </tr>
  ) : (
    filteredTasks.map((task) => (
      <tr key={task._id}>
        {/* Client */}
        <td className="border p-3">
          {task.isTemporaryClient
            ? `${task.temporaryClient?.firstName || ""} ${task.temporaryClient?.lastName || ""}`.trim() || "Client temporaire"
            : task.client
              ? `${task.client.firstName} ${task.client.lastName}`
              : "Client supprimé"}
        </td>

        {/* Service */}
        <td className="border p-3">
          {task.service?.name || "Service supprimé"}
        </td>

        {/* Assiette */}
        <td className="border p-3">
          {Number(task.assiette || 0).toLocaleString("fr-FR")}
        </td>

        {/* Montant */}
        <td className="border p-3">
          {Number(task.montant || 0).toLocaleString("fr-FR")}
        </td>

        {/* Date de création */}
        <td className="border p-3">
          {task.createdAt
            ? new Date(task.createdAt).toLocaleDateString("fr-FR")
            : "-"}
        </td>

        {/* Date limite */}
        <td className="border p-3">
          {task.dueDate
            ? new Date(task.dueDate).toLocaleDateString("fr-FR")
            : "-"}
        </td>

      {/* Mode de paiement */}
<td className="border p-3">
  {typeof task.paymentMethod === "object" &&
   task.paymentMethod !== null
    ? task.paymentMethod.name || "-"
    : task.paymentMethod || "-"}
</td>

       

        {/* Actions */}
        <td className="border p-3">
          {task.status === "nouvelle" && !task.employee ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleEdit(task)}
                className="bg-amber-500 text-white px-3 py-1 rounded hover:bg-amber-600"
              >
                Modifier
              </button>

              {!task.sentToEmployee ? (
                <button
                  type="button"
                  onClick={() => sendTaskToEmployee(task._id)}
                  className="bg-green-600 text-white px-3 py-1 rounded"
                >
                  Envoyer à l’agent
                </button>
              ) : (
                <span className="text-green-600">
                  Envoyée à l’agent
                </span>
              )}

              <button
                className="px-3 py-1 bg-red-500 text-white rounded"
                onClick={() => handleCancel(task._id)}
              >
                Annuler
              </button>
            </div>
          ) : task.status === "annulee" ? (
            <button
              className="px-3 py-1 bg-green-500 text-white rounded"
              onClick={() => handleReactivate(task._id)}
            >
              Réactiver
            </button>
          ) : (
            <span className="text-gray-500">
              Non modifiable
            </span>
          )}
        </td>
      </tr>
    ))
  )}
</tbody>
      </table>
    </div>
  );
}
