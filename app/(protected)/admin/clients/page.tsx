
"use client";

import { useEffect, useState } from "react";

import EditClientForm from "@/components/clients/EditClientForm";
import DeleteConfirmation from "@/components/common/DeleteConfirmation";
import ClientForm from "@/components/clients/ClientForm";
import ClientServicesDialog from "@/components/clients/ClientServicesDialog";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Client = {
  _id: string;
  code_client?: string;

  firstName: string;
  lastName: string;

  contact: string;
  mobile?: string;
  mobile2?: string;
  email?: string;

  address: string;
  addressAr?: string;
  wilaya?: string;
  wilayaAr?: string;

  tradeName?: string;
  tradeNameAr?: string;

  socialReason?: string;
  socialReasonAr?: string;

  activity?: string;
  activityAr?: string;

  activityAddress?: string;
  activityAddressAr?: string;

  nif: string;
  nis: string;
  ai?: string;
  rc: string;
  bp?: string;

  inspection?: string;
  derection?: string;
  taxRevenue?: string;

  registrationDate?: string | Date | null;

  casnos_n?: string;
  cnas_n?: string;
  cacobathph_n?: string;

  fileStatus?: string;
  fileManager?: string;

  openingDate?: string | Date | null;
  closingDate?: string | Date | null;

  remark?: string;
  isActive: boolean;
};

type PreviewClient = {
  _excelRow: number;
  _valid: boolean;
  _errors: string[];
  code_client?: string;
  firstName?: string;
  lastName?: string;
  nif?: string;
  nis?: string;
  ai?: string;
  rc?: string;
  contact?: string;
  mobile?: string;
  email?: string;
  address?: string;
};

type PreviewResult = {
  totalRows: number;
  uniqueRows: number;
  removedDuplicates: number;
  validRows: number;
  invalidRows: number;
  errors: string[];
  preview: PreviewClient[];
};

// جميع الأعمدة التي ستظهر في جدول العملاء
const clientColumns: {
  key: keyof Client;
  label: string;
}[] = [
  { key: "code_client", label: "Code client" },

  { key: "firstName", label: "Prénom" },
  { key: "lastName", label: "Nom" },

  { key: "contact", label: "Téléphone fixe" },
  { key: "mobile", label: "Mobile" },
  { key: "mobile2", label: "Mobile 2" },
  { key: "email", label: "E-mail" },

  { key: "address", label: "Adresse personnelle" },
  { key: "addressAr", label: "Adresse personnelle (AR)" },
  { key: "wilaya", label: "Wilaya" },
  { key: "wilayaAr", label: "Wilaya (AR)" },

  { key: "tradeName", label: "Nom commercial" },
  { key: "tradeNameAr", label: "Nom commercial (AR)" },

  { key: "socialReason", label: "Raison sociale" },
  { key: "socialReasonAr", label: "Raison sociale (AR)" },

  { key: "activity", label: "Activité" },
  { key: "activityAr", label: "Activité (AR)" },

  { key: "activityAddress", label: "Adresse activité" },
  { key: "activityAddressAr", label: "Adresse activité (AR)" },

  { key: "nif", label: "NIF" },
  { key: "nis", label: "NIS" },
  { key: "ai", label: "AI" },
  { key: "rc", label: "RC" },
  { key: "bp", label: "BP" },

  { key: "inspection", label: "Inspection fiscale" },
  { key: "derection", label: "Direction" },
  { key: "taxRevenue", label: "Recette fiscale" },

  { key: "registrationDate", label: "Date d'inscription" },

  { key: "casnos_n", label: "N° CASNOS" },
  { key: "cnas_n", label: "N° CNAS" },
  { key: "cacobathph_n", label: "N° CACOBATPH" },

  { key: "fileStatus", label: "État du dossier" },
  { key: "fileManager", label: "Gestionnaire du dossier" },

  { key: "openingDate", label: "Date d'ouverture" },
  { key: "closingDate", label: "Date de clôture" },

  { key: "remark", label: "Remarque" },
];

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  if (value instanceof Date) {
    return isNaN(value.getTime())
      ? "-"
      : value.toLocaleDateString("fr-FR");
  }

  // التعامل مع التواريخ القادمة من MongoDB بصيغة string
  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T/.test(value)
  ) {
    const date = new Date(value);

    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString("fr-FR");
    }
  }

  return String(value);
}

export default function ClientsPage() {
  const [open, setOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);

  const [servicesOpen, setServicesOpen] = useState(false);
  const [servicesClient, setServicesClient] = useState<Client | null>(null);

  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Excel import states
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    void loadClients();
  }, []);

  async function loadClients() {
    try {
      const res = await fetch("/api/clients");
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(
          data.message || "Erreur lors du chargement des clients"
        );
      }

      setClients(data.clients || []);
    } catch (error) {
      console.error(error);
      alert("Erreur lors du chargement des clients");
    }
  }

  async function deleteClient(id: string) {
    try {
      const res = await fetch(`/api/clients/${id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.message || "Erreur lors de la suppression");
        return;
      }

      await loadClients();
    } catch (error) {
      console.error(error);
      alert("Une erreur est survenue lors de la suppression");
    }
  }

  function resetImport() {
    setImportFile(null);
    setPreview(null);
    setLoadingPreview(false);
    setImporting(false);
  }

  async function handlePreview() {
    if (!importFile) {
      alert("Veuillez sélectionner un fichier Excel");
      return;
    }

    setLoadingPreview(true);
    setPreview(null);

    try {
      const formData = new FormData();
      formData.append("file", importFile);
      formData.append("action", "preview");

      const res = await fetch("/api/clients", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.message || "Erreur lors de la lecture du fichier");
        return;
      }

      setPreview(data);
    } catch (error) {
      console.error(error);
      alert("Erreur lors de la lecture du fichier");
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleImport() {
    if (!importFile || !preview) return;

    if (preview.validRows === 0) {
      alert("Aucun client valide à importer");
      return;
    }

    const confirmed = window.confirm(
      `Vous allez remplacer la liste active des clients.

Nombre de clients valides à importer : ${preview.validRows}
Lignes identiques supprimées : ${preview.removedDuplicates}
Lignes invalides ignorées : ${preview.invalidRows}

Les anciens clients seront désactivés.

Voulez-vous continuer ?`
    );

    if (!confirmed) return;

    setImporting(true);

    try {
      const formData = new FormData();
      formData.append("file", importFile);
      formData.append("action", "import");

      const res = await fetch("/api/clients", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(
          data.message +
            (data.errors?.length ? "\n" + data.errors.join("\n") : "")
        );
        return;
      }

      alert(data.message);

      setImportOpen(false);
      resetImport();

      await loadClients();
    } catch (error) {
      console.error(error);
      alert("Une erreur est survenue lors de l'importation");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="p-6">
      {/* Titre et boutons */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <h1 className="text-3xl font-bold">
          Gestion des clients
        </h1>

        <div className="flex flex-wrap gap-2">
          {/* Importation Excel */}
          <Dialog
            open={importOpen}
            onOpenChange={(value) => {
              setImportOpen(value);

              if (!value) {
                resetImport();
              }
            }}
          >
            <DialogTrigger asChild>
              <button
                type="button"
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
              >
                Importer Excel
              </button>
            </DialogTrigger>

            <DialogContent className="max-w-6xl w-[95vw] max-h-[95vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  Importation des clients Excel
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-900">
                  Sélectionnez votre fichier Excel.
                  Les formats acceptés sont XLSX et XLS.
                  Taille maximale : 10 MB.
                </div>

                <div>
                  <label className="block font-medium mb-2">
                    Fichier Excel
                  </label>

                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={(e) => {
                      setImportFile(e.target.files?.[0] || null);
                      setPreview(null);
                    }}
                    className="w-full border rounded-lg p-2"
                  />
                </div>

                {importFile && (
                  <div className="text-sm text-gray-600">
                    Fichier sélectionné : {importFile.name}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handlePreview}
                  disabled={!importFile || loadingPreview || importing}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loadingPreview
                    ? "Lecture du fichier..."
                    : "Analyser et prévisualiser"}
                </button>

                {preview && (
                  <div className="space-y-4">
                    {/* Statistiques */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="bg-gray-100 p-4 rounded-lg">
                        <p className="text-sm text-gray-600">
                          Lignes originales
                        </p>
                        <p className="text-2xl font-bold">
                          {preview.totalRows}
                        </p>
                      </div>

                      <div className="bg-amber-50 p-4 rounded-lg">
                        <p className="text-sm text-amber-700">
                          Doublons identiques supprimés
                        </p>
                        <p className="text-2xl font-bold text-amber-700">
                          {preview.removedDuplicates}
                        </p>
                      </div>

                      <div className="bg-green-50 p-4 rounded-lg">
                        <p className="text-sm text-green-700">
                          Clients valides
                        </p>
                        <p className="text-2xl font-bold text-green-700">
                          {preview.validRows}
                        </p>
                      </div>

                      <div className="bg-red-50 p-4 rounded-lg">
                        <p className="text-sm text-red-700">
                          Lignes invalides
                        </p>
                        <p className="text-2xl font-bold text-red-700">
                          {preview.invalidRows}
                        </p>
                      </div>
                    </div>

                    {/* Liste des erreurs */}
                    {preview.errors.length > 0 && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <h3 className="font-bold text-red-700 mb-2">
                          Erreurs détectées ({preview.errors.length})
                        </h3>

                        <div className="max-h-40 overflow-y-auto text-sm space-y-1">
                          {preview.errors.map((error, index) => (
                            <p key={index} className="text-red-700">
                              {error}
                            </p>
                          ))}
                        </div>

                        <p className="text-sm text-red-700 mt-2">
                          Les lignes invalides seront ignorées. Les clients
                          valides peuvent être importés.
                        </p>
                      </div>
                    )}

                    {preview.errors.length === 0 && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-green-700">
                        Le fichier est valide et prêt à être importé.
                      </div>
                    )}

                    {/* جدول المعاينة */}
                    {preview.preview.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="font-bold text-lg">
                          Aperçu des clients
                        </h3>

                        <div className="overflow-auto max-h-[60vh] border rounded-lg">
                          <table className="min-w-[1100px] w-full text-sm border-collapse">
                            <thead className="bg-gray-100 sticky top-0 z-10">
                              <tr>
                                <th className="p-3 border">Ligne Excel</th>
                                <th className="p-3 border">Code client</th>
                                <th className="p-3 border">Nom</th>
                                <th className="p-3 border">Prénom</th>
                                <th className="p-3 border">NIF</th>
                                <th className="p-3 border">NIS</th>
                                <th className="p-3 border">AI</th>
                                <th className="p-3 border">RC</th>
                                <th className="p-3 border">Téléphone</th>
                                <th className="p-3 border">E-mail</th>
                                <th className="p-3 border">Adresse</th>
                                <th className="p-3 border">État</th>
                                <th className="p-3 border">Erreurs</th>
                              </tr>
                            </thead>

                            <tbody>
                              {preview.preview.map((client, index) => (
                                <tr
                                  key={`${client._excelRow}-${index}`}
                                  className={
                                    client._valid
                                      ? "bg-white hover:bg-gray-50"
                                      : "bg-red-50 hover:bg-red-100"
                                  }
                                >
                                  <td className="p-2 border">
                                    {client._excelRow}
                                  </td>
                                  <td className="p-2 border">
                                    {client.code_client || "-"}
                                  </td>
                                  <td className="p-2 border">
                                    {client.lastName || "-"}
                                  </td>
                                  <td className="p-2 border">
                                    {client.firstName || "-"}
                                  </td>
                                  <td className="p-2 border">
                                    {client.nif || "-"}
                                  </td>
                                  <td className="p-2 border">
                                    {client.nis || "-"}
                                  </td>
                                  <td className="p-2 border">
                                    {client.ai || "-"}
                                  </td>
                                  <td className="p-2 border">
                                    {client.rc || "-"}
                                  </td>
                                  <td className="p-2 border">
                                    {client.mobile || client.contact || "-"}
                                  </td>
                                  <td className="p-2 border">
                                    {client.email || "-"}
                                  </td>
                                  <td className="p-2 border">
                                    {client.address || "-"}
                                  </td>
                                  <td className="p-2 border text-center">
                                    {client._valid ? (
                                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded">
                                        Valide
                                      </span>
                                    ) : (
                                      <span className="bg-red-100 text-red-700 px-2 py-1 rounded">
                                        Erreur
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-2 border text-red-700 min-w-[200px]">
                                    {client._errors?.length
                                      ? client._errors.join(" ; ")
                                      : "-"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <p className="text-xs text-gray-500">
                          Faites défiler horizontalement pour consulter toutes
                          les colonnes et verticalement pour consulter toutes
                          les lignes.
                        </p>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleImport}
                      disabled={preview.validRows === 0 || importing}
                      className="w-full bg-green-600 hover:bg-green-700 text-white p-3 rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {importing
                        ? "Importation en cours..."
                        : `Enregistrer et importer ${preview.validRows} clients`}
                    </button>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          {/* Création client */}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button
                type="button"
                onClick={() => setEditingClient(null)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
              >
                Créer un client
              </button>
            </DialogTrigger>

            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              {editingClient ? (
                <EditClientForm
                  client={editingClient}
                  onSuccess={() => {
                    setOpen(false);
                    setEditingClient(null);
                    loadClients();
                  }}
                />
              ) : (
                <ClientForm
                  onSuccess={() => {
                    setOpen(false);
                    loadClients();
                  }}
                />
              )}
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* الجدول الرئيسي: جميع معلومات العملاء */}
      <div className="border rounded-lg shadow-sm">
        <div className="flex flex-wrap justify-between items-center gap-2 p-3 bg-gray-50 border-b">
          <h2 className="font-bold text-lg">
            Liste complète des clients
          </h2>

          <span className="text-sm text-gray-600">
            {clients.length} clients
          </span>
        </div>

        <div className="overflow-auto max-h-[75vh]">
          <table className="min-w-max w-full text-sm border-collapse">
            <thead className="bg-gray-100 sticky top-0 z-20">
              <tr>
                {clientColumns.map((column) => (
                  <th
                    key={column.key}
                    className="p-3 border whitespace-nowrap text-left font-bold"
                  >
                    {column.label}
                  </th>
                ))}

                <th className="p-3 border whitespace-nowrap">
                  Statut
                </th>

                <th className="p-3 border whitespace-nowrap">
                  Services
                </th>

                <th className="p-3 border whitespace-nowrap sticky right-0 bg-gray-100 z-30">
                  Opérations
                </th>
              </tr>
            </thead>

            <tbody>
              {clients.length === 0 ? (
                <tr>
                  <td
                    colSpan={clientColumns.length + 3}
                    className="p-6 text-center text-gray-500"
                  >
                    Aucun client trouvé.
                  </td>
                </tr>
              ) : (
                clients.map((client) => (
                  <tr
                    key={client._id}
                    className="hover:bg-blue-50"
                  >
                    {clientColumns.map((column) => (
                      <td
                        key={column.key}
                        className="p-3 border whitespace-nowrap"
                      >
                        {displayValue(client[column.key])}
                      </td>
                    ))}

                    <td className="p-3 border text-center">
                      {client.isActive ? (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded font-medium">
                          Actif
                        </span>
                      ) : (
                        <span className="bg-gray-200 text-gray-700 px-2 py-1 rounded font-medium">
                          Inactif
                        </span>
                      )}
                    </td>

                    <td className="p-3 border text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setServicesClient(client);
                          setServicesOpen(true);
                        }}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded"
                      >
                        Récurrent
                      </button>
                    </td>

                    <td className="p-3 border sticky right-0 bg-white z-10">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingClient(client);
                            setOpen(true);
                          }}
                          className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1 rounded"
                        >
                          Modifier
                        </button>

                        <DeleteConfirmation
                          title="Supprimer le client"
                          description="Voulez-vous vraiment supprimer ce client ?"
                          onConfirm={() => deleteClient(client._id)}
                        >
                          <button
                            type="button"
                            className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded"
                          >
                            Supprimer
                          </button>
                        </DeleteConfirmation>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-gray-500 p-3 border-t">
          Faites défiler horizontalement pour consulter toutes les colonnes
          et verticalement pour consulter tous les clients.
        </p>
      </div>

      {/* Services du client */}
      {servicesClient && (
        <ClientServicesDialog
          open={servicesOpen}
          onOpenChange={setServicesOpen}
          clientId={servicesClient._id}
        />
      )}
    </div>
  );
}
