
"use client";

import { useEffect, useRef, useState } from "react";

import DeleteConfirmation from "@/components/common/DeleteConfirmation";
import ServiceForm from "@/components/services/ServiceForm";
import EditServiceForm from "@/components/services/EditServiceForm";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Service = {
  _id: string;
  name: string;
  description: string;
  direction: string;
  date_recurent: string;
  date_limite: string;

  Prix_Traitement_chifré: number;
  Prix_Traitement_néant: number;
  Prix_secretaireC: number;
  Prix_secretaireN: number;
  Prix_service_Agent: number;
  Prix_Agent: number;

  isRecurring: boolean;
  recurrence: string | null;
  isActive: boolean;
};

type ImportedService = Omit<Service, "_id">;

type ImportError = {
  row: number;
  message: string;
};

type PreviewResult = {
  success: boolean;
  services: ImportedService[];
  errors: ImportError[];
  total: number;
  errorCount: number;
};

export default function ServicesPage() {
  const [open, setOpen] = useState(false);

  const [services, setServices] = useState<Service[]>([]);

  const [selectedService, setSelectedService] =
    useState<Service | null>(null);

  // ملف Excel
  const [excelFile, setExcelFile] = useState<File | null>(null);

  // بيانات المعاينة
  const [previewData, setPreviewData] =
    useState<PreviewResult | null>(null);

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loadingImport, setLoadingImport] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [importMessage, setImportMessage] = useState("");

  useEffect(() => {
    loadServices();
  }, []);

  // جلب الخدمات
  async function loadServices() {
    try {
      const res = await fetch("/api/services");
      const data = await res.json();

      if (data.success) {
        setServices(data.services);
      }
    } catch (error) {
      console.error("LOAD SERVICES ERROR:", error);
      alert("Erreur lors du chargement des services.");
    }
  }

  // اختيار ملف Excel
  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    setPreviewData(null);
    setImportMessage("");

    if (!file) {
      setExcelFile(null);
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!["xlsx", "xls"].includes(extension || "")) {
      alert("Veuillez sélectionner un fichier Excel (.xlsx ou .xls).");

      event.target.value = "";
      setExcelFile(null);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("Le fichier ne doit pas dépasser 10 Mo.");

      event.target.value = "";
      setExcelFile(null);
      return;
    }

    setExcelFile(file);
  }

  // معاينة Excel
  async function handlePreview() {
    if (!excelFile) {
      alert("Veuillez sélectionner un fichier Excel.");
      return;
    }

    try {
      setLoadingPreview(true);
      setPreviewData(null);
      setImportMessage("");

      const formData = new FormData();

      formData.append("file", excelFile);
      formData.append("action", "preview");

      const res = await fetch("/api/services/import", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      setPreviewData({
        success: data.success,
        services: data.services || [],
        errors: data.errors || [],
        total: data.total || 0,
        errorCount: data.errorCount || 0,
      });

      if (!res.ok && !data.errors?.length) {
        setImportMessage(
          data.message || "Erreur lors de la lecture du fichier."
        );
      }
    } catch (error) {
      console.error("PREVIEW ERROR:", error);
      setImportMessage("Erreur lors de la lecture du fichier Excel.");
    } finally {
      setLoadingPreview(false);
    }
  }

  // تأكيد الاستيراد
  async function handleImport() {
    if (!excelFile || !previewData) {
      alert("Veuillez d'abord prévisualiser le fichier.");
      return;
    }

    if (!previewData.success || previewData.errors.length > 0) {
      alert("Veuillez corriger les erreurs avant l'importation.");
      return;
    }

    const confirmed = window.confirm(
      "Attention ! Les services actifs actuels seront archivés et remplacés par les services du fichier Excel. Voulez-vous continuer ?"
    );

    if (!confirmed) return;

    try {
      setLoadingImport(true);
      setImportMessage("");

      const formData = new FormData();

      formData.append("file", excelFile);
      formData.append("action", "import");

      const res = await fetch("/api/services/import", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setImportMessage(
          data.message || "Erreur lors de l'importation."
        );
        return;
      }

      setImportMessage(
        `Importation réussie : ${data.importedCount} services importés. ${data.archivedCount} anciens services archivés.`
      );

      setExcelFile(null);
      setPreviewData(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await loadServices();
    } catch (error) {
      console.error("IMPORT ERROR:", error);
      setImportMessage("Erreur lors de l'importation des services.");
    } finally {
      setLoadingImport(false);
    }
  }

  // إعادة ضبط الاستيراد
  function resetImport() {
    setExcelFile(null);
    setPreviewData(null);
    setImportMessage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // أرشفة خدمة
  async function deleteService(id: string) {
    try {
      const res = await fetch(`/api/services/${id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!data.success) {
        alert(data.message);
        return;
      }

      await loadServices();
    } catch (error) {
      console.error("DELETE SERVICE ERROR:", error);
      alert("Erreur lors de l'archivage du service.");
    }
  }

  function getRecurrenceLabel(recurrence: string | null) {
    switch (recurrence) {
      case "mensuel":
        return "Mensuel";
      case "trimestriel":
        return "Trimestriel";
      case "semestriel":
        return "Semestriel";
      case "annuel":
        return "Annuel";
      case "ponctuel":
        return "Ponctuel";
      default:
        return "-";
    }
  }

  return (
    <div className="p-6 space-y-8">

      {/* العنوان والأزرار */}
      <div className="flex flex-wrap justify-between items-center gap-4">

        <h1 className="text-3xl font-bold">
          Gestion des services
        </h1>

        <div className="flex flex-wrap gap-3">

          {/* إضافة خدمة */}
          <Dialog open={open} onOpenChange={setOpen}>

            <DialogTrigger asChild>
              <button
                onClick={() => setSelectedService(null)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
              >
                Ajouter un service
              </button>
            </DialogTrigger>

            <DialogContent className="max-w-xl">

              <DialogHeader>
                <DialogTitle>
                  {selectedService
                    ? "Modifier le service"
                    : "Ajouter un service"}
                </DialogTitle>
              </DialogHeader>

              {selectedService ? (
                <EditServiceForm
                  service={selectedService}
                  onSuccess={async () => {
                    setOpen(false);
                    setSelectedService(null);
                    await loadServices();
                  }}
                />
              ) : (
                <ServiceForm
                  onSuccess={async () => {
                    setOpen(false);
                    await loadServices();
                  }}
                />
              )}

            </DialogContent>
          </Dialog>

        </div>
      </div>

      {/* قسم استيراد Excel */}
      <div className="border rounded-xl p-5 bg-white shadow-sm space-y-4">

        <div>
          <h2 className="text-xl font-bold">
            Importer les services depuis Excel
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Sélectionnez un fichier Excel pour afficher ses données avant de les importer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            className="block w-full sm:w-auto text-sm border rounded-lg p-2"
          />

          <button
            type="button"
            onClick={handlePreview}
            disabled={!excelFile || loadingPreview || loadingImport}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-5 py-2 rounded-lg"
          >
            {loadingPreview ? "Lecture..." : "Afficher les données"}
          </button>

          <button
            type="button"
            onClick={resetImport}
            disabled={loadingPreview || loadingImport}
            className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg"
          >
            Réinitialiser
          </button>

        </div>

        {excelFile && (
          <p className="text-sm text-gray-600">
            Fichier sélectionné :{" "}
            <strong>{excelFile.name}</strong>
          </p>
        )}

        {importMessage && (
          <div className="p-3 rounded-lg bg-blue-50 text-blue-800 text-sm">
            {importMessage}
          </div>
        )}

        {/* نتائج المعاينة */}
        {previewData && (
          <div className="space-y-4 pt-4">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <h3 className="text-lg font-bold">
                Aperçu des données Excel
              </h3>

              <div className="flex flex-wrap gap-3 text-sm">

                <span className="bg-blue-100 text-blue-800 px-3 py-2 rounded-lg">
                  Services : {previewData.total}
                </span>

                <span className="bg-red-100 text-red-700 px-3 py-2 rounded-lg">
                  Erreurs : {previewData.errorCount}
                </span>

              </div>

            </div>

            {/* جدول البيانات */}
            {previewData.services.length > 0 && (
              <div className="overflow-x-auto border rounded-lg">

                <table className="min-w-[1800px] w-full text-sm border-collapse">

                  <thead className="bg-gray-100">

                    <tr>
                      <th className="border p-3">Nom</th>
                      <th className="border p-3">Description</th>
                      <th className="border p-3">Direction</th>
                      <th className="border p-3">Date récurrente</th>
                      <th className="border p-3">Date limite</th>

                      <th className="border p-3">Prix traitement chifré</th>
                      <th className="border p-3">Prix traitement néant</th>
                      <th className="border p-3">Prix secrétaire C</th>
                      <th className="border p-3">Prix secrétaire N</th>
                      <th className="border p-3">Prix service Agent</th>
                      <th className="border p-3">Prix Agent</th>

                      <th className="border p-3">Récurrent</th>
                      <th className="border p-3">Récurrence</th>
                    </tr>

                  </thead>

                  <tbody>

                    {previewData.services.map((service, index) => (

                      <tr key={index} className="hover:bg-gray-50">

                        <td className="border p-3 font-medium">
                          {service.name}
                        </td>

                        <td className="border p-3">
                          {service.description || "-"}
                        </td>

                        <td className="border p-3">
                          {service.direction || "-"}
                        </td>

                        <td className="border p-3">
                          {service.date_recurent || "-"}
                        </td>

                        <td className="border p-3">
                          {service.date_limite || "-"}
                        </td>

                        <td className="border p-3 text-center">
                          {service.Prix_Traitement_chifré}
                        </td>

                        <td className="border p-3 text-center">
                          {service.Prix_Traitement_néant}
                        </td>

                        <td className="border p-3 text-center">
                          {service.Prix_secretaireC}
                        </td>

                        <td className="border p-3 text-center">
                          {service.Prix_secretaireN}
                        </td>

                        <td className="border p-3 text-center">
                          {service.Prix_service_Agent}
                        </td>

                        <td className="border p-3 text-center">
                          {service.Prix_Agent}
                        </td>

                        <td className="border p-3 text-center">
                          {service.isRecurring ? "Oui" : "Non"}
                        </td>

                        <td className="border p-3 text-center">
                          {getRecurrenceLabel(service.recurrence)}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>
            )}

            {/* عرض الأخطاء */}
            {previewData.errors.length > 0 && (
              <div className="border border-red-200 rounded-lg p-4 bg-red-50">

                <h3 className="font-bold text-red-700 mb-3">
                  Erreurs détectées dans le fichier
                </h3>

                <div className="space-y-2">

                  {previewData.errors.map((error, index) => (
                    <div
                      key={index}
                      className="text-sm text-red-700 border-b border-red-200 pb-2"
                    >
                      <strong>
                        {error.row === 0
                          ? "Fichier"
                          : `Ligne ${error.row}`}
                        :
                      </strong>{" "}
                      {error.message}
                    </div>
                  ))}

                </div>

              </div>
            )}

            {/* نتيجة المعاينة */}
            {previewData.success &&
              previewData.errors.length === 0 &&
              previewData.services.length > 0 && (

              <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-4">

                <p className="font-semibold">
                  Les données ont été vérifiées avec succès.
                </p>

                <p className="text-sm mt-1">
                  Vous pouvez maintenant confirmer l'importation.
                </p>

              </div>
            )}

            {/* زر التأكيد */}
            <div className="flex justify-end">

              <button
                type="button"
                onClick={handleImport}
                disabled={
                  !previewData.success ||
                  previewData.errors.length > 0 ||
                  previewData.services.length === 0 ||
                  loadingImport ||
                  loadingPreview
                }
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-lg"
              >
                {loadingImport
                  ? "Importation en cours..."
                  : "Confirmer l'importation"}
              </button>

            </div>

          </div>
        )}

      </div>

      {/* جدول الخدمات الموجودة في MongoDB */}
      <div className="space-y-4">

        <h2 className="text-xl font-bold">
          Liste des services actifs
        </h2>

        <div className="overflow-x-auto">

          <table className="min-w-[1200px] w-full border-collapse border text-sm">

            <thead className="bg-gray-100">

              <tr>

                <th className="border p-3">Nom de service</th>
                <th className="border p-3">Description</th>
                 <th className="border p-3">Direction</th>
                <th className="border p-3">Prix traitement chifré</th>
                <th className="border p-3">Prix traitement néant</th>
                <th className="border p-3">Prix secrétaire C</th>
                <th className="border p-3">Prix secrétaire N</th>
                <th className="border p-3">Prix service Agent</th>
                <th className="border p-3">Prix Agent</th>
                <th className="border p-3">Statut</th>
                <th className="border p-3">Récurrence</th>
                <th className="border p-3">Opérations</th>

              </tr>

            </thead>

            <tbody>

              {services.length === 0 ? (

                <tr>
                  <td
                    colSpan={11}
                    className="border p-5 text-center text-gray-500"
                  >
                    Aucun service actif.
                  </td>
                </tr>

              ) : (

                services.map((service) => (

                  <tr key={service._id}>

                    <td className="border p-3 font-medium">
                      {service.name}
                    </td>

                    <td className="border p-3">
                      {service.description}
                    </td>

                    <td className="border p-3 text-center">
                      {service.direction}
                    </td>

                     <td className="border p-3 text-center">
                      {service.Prix_Traitement_chifré}
                    </td>

                    <td className="border p-3 text-center">
                      {service.Prix_Traitement_néant}
                    </td>

                    <td className="border p-3 text-center">
                      {service.Prix_secretaireC}
                    </td>

                    <td className="border p-3 text-center">
                      {service.Prix_secretaireN}
                    </td>

                    <td className="border p-3 text-center">
                      {service.Prix_service_Agent}
                    </td>

                    <td className="border p-3 text-center">
                      {service.Prix_Agent}
                    </td>

                    <td className="border p-3 text-center">

                      <span className="px-2 py-1 rounded text-white text-xs bg-green-600">
                        Active
                      </span>

                    </td>

                    <td className="border p-3 text-center">

                      {service.isRecurring ? (

                        <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs">
                          {getRecurrenceLabel(service.recurrence)}
                        </span>

                      ) : (

                        <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs">
                          Ponctuel
                        </span>

                      )}

                    </td>

                    <td className="border p-3">

                      <div className="flex justify-center gap-2">

                        <button
                          onClick={() => {
                            setSelectedService(service);
                            setOpen(true);
                          }}
                          className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1 rounded"
                        >
                          Modifier
                        </button>

                        <DeleteConfirmation
                          title="Archiver le service"
                          description="Voulez-vous vraiment archiver ce service ?"
                          onConfirm={() => deleteService(service._id)}
                        >
                          <button className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded">
                            Archiver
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

      </div>

    </div>
  );
}
