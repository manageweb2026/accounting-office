
"use client";

import { useEffect } from "react";
import {
  useForm,
  type UseFormRegister,
  type SubmitHandler,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  clientSchema,
  ClientFormData,
} from "@/lib/validations/client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

type EditClientFormProps = {
  client: any;
  onSuccess?: () => void;
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <details open className="mb-4 rounded-lg border p-4">
      <summary className="cursor-pointer font-semibold text-blue-900">
        {title}
      </summary>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {children}
      </div>
    </details>
  );
}

function Field({
  label,
  name,
  register,
  type = "text",
  placeholder,
}: {
  label: string;
  name: keyof ClientFormData;
  register: UseFormRegister<ClientFormData>;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium">{label}</label>
      <Input
        type={type}
        placeholder={placeholder || label}
        {...register(name)}
      />
    </div>
  );
}

function formatDate(value: unknown): string {
  if (!value) return "";

  const date = new Date(value as string | number | Date);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function EditClientForm({
  client,
  onSuccess,
}: EditClientFormProps) {
  const form = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      code_client: "",
      clientType: "personne_physique",
      firstName: "",
      lastName: "",
      contact: "",
      mobile: "",
      mobile2: "",
      email: "",
      address: "",
      addressAr: "",
      wilaya: "",
      wilayaAr: "",
      country: "Algérie",
      tradeName: "",
      tradeNameAr: "",
      socialReason: "",
      socialReasonAr: "",
      activity: "",
      activityAr: "",
      activityAddress: "",
      activityAddressAr: "",
      nif: "",
      nis: "",
      ai: "",
      rc: "",
      bp: "",
      inspection: "",
      derection: "",
      taxRevenue: "",
      taxInspectionAr: "",
      taxRevenueAr: "",
      registrationDate: "",
      casnos_n: "",
      casnos_lieu: "",
      casnos_password: "",
      cnas_n: "",
      cnas_lieu: "",
      cnas_password: "",
      cacobathph_n: "",
      cacobathph_lieu: "",
      cacobathph_password: "",
      fileStatus: "",
      fileManager: "",
      openingDate: "",
      closingDate: "",
      remark: "",
      isActive: true,
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    setValue,
  } = form;

  useEffect(() => {
    if (!client) return;

    form.reset({
      code_client: client.code_client || "",
      clientType: client.clientType || "personne_physique",
      firstName: client.firstName || "",
      lastName: client.lastName || "",
      contact: client.contact || "",
      mobile: client.mobile || "",
      mobile2: client.mobile2 || "",
      email: client.email || "",
      address: client.address || "",
      addressAr: client.addressAr || "",
      wilaya: client.wilaya || "",
      wilayaAr: client.wilayaAr || "",
      country: client.country || "Algérie",

      tradeName: client.tradeName || "",
      tradeNameAr: client.tradeNameAr || "",
      socialReason: client.socialReason || "",
      socialReasonAr: client.socialReasonAr || "",
      activity: client.activity || "",
      activityAr: client.activityAr || "",
      activityAddress: client.activityAddress || "",
      activityAddressAr: client.activityAddressAr || "",

      nif: client.nif || "",
      nis: client.nis || "",
      ai: client.ai || "",
      rc: client.rc || "",
      bp: client.bp || "",

      inspection: client.inspection || "",
      derection: client.derection || "",
      taxRevenue: client.taxRevenue || "",
      taxInspectionAr: client.taxInspectionAr || "",
      taxRevenueAr: client.taxRevenueAr || "",
      registrationDate: formatDate(client.registrationDate),

      casnos_n: client.casnos_n || "",
      casnos_lieu: client.casnos_lieu || "",
      casnos_password: "",

      cnas_n: client.cnas_n || "",
      cnas_lieu: client.cnas_lieu || "",
      cnas_password: "",

      cacobathph_n: client.cacobathph_n || "",
      cacobathph_lieu: client.cacobathph_lieu || "",
      cacobathph_password: "",

      fileStatus: client.fileStatus || "",
      fileManager: client.fileManager || "",
      openingDate: formatDate(client.openingDate),
      closingDate: formatDate(client.closingDate),
      remark: client.remark || "",

      isActive: client.isActive ?? true,
    });
  }, [client, form]);

  const onSubmit: SubmitHandler<ClientFormData> = async (data) => {
    try {
      const payload: Partial<ClientFormData> = { ...data };

      // Conserver les anciens mots de passe si les champs sont vides
      if (!data.casnos_password?.trim()) {
        delete payload.casnos_password;
      }

      if (!data.cnas_password?.trim()) {
        delete payload.cnas_password;
      }

      if (!data.cacobathph_password?.trim()) {
        delete payload.cacobathph_password;
      }

      const res = await fetch(`/api/clients/${client._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        toast.error(result.message || "Impossible de modifier le client.");
        return;
      }

      toast.success("Client modifié avec succès.");
      onSuccess?.();
    } catch (error) {
      console.error(error);
      toast.error("Une erreur est survenue lors de la modification.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col space-y-4">
      <div className="max-h-[70vh] overflow-y-auto pr-2">

        <Section title="1. Informations générales">
          <div>
            <label className="mb-2 block text-sm font-medium">Type de client</label>
            <select
              className="h-10 w-full rounded-md border bg-background px-3"
              {...register("clientType")}
            >
              <option value="personne_physique">Personne physique</option>
              <option value="personne_morale">Personne morale</option>
            </select>
          </div>

          <Field label="Code client" name="code_client" register={register} />

          <div>
            <label className="mb-2 block text-sm font-medium">Nom *</label>
            <Input {...register("lastName")} />
            {errors.lastName && (
              <p className="mt-1 text-sm text-red-500">{errors.lastName.message}</p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Prénom *</label>
            <Input {...register("firstName")} />
            {errors.firstName && (
              <p className="mt-1 text-sm text-red-500">{errors.firstName.message}</p>
            )}
          </div>

          <Field label="Téléphone fixe" name="contact" register={register} />
          <Field label="Téléphone mobile 1" name="mobile" register={register} />
          <Field label="Téléphone mobile 2" name="mobile2" register={register} />
          <Field label="Adresse e-mail" name="email" register={register} type="email" />
          <Field label="Adresse personnelle" name="address" register={register} />
          <Field label="Adresse personnelle (arabe)" name="addressAr" register={register} />
          <Field label="Wilaya" name="wilaya" register={register} />
          <Field label="Wilaya (arabe)" name="wilayaAr" register={register} />
          <Field label="Pays" name="country" register={register} />
        </Section>

        <Section title="2. Informations commerciales et juridiques">
          <Field label="Nom commercial" name="tradeName" register={register} />
          <Field label="Nom commercial (arabe)" name="tradeNameAr" register={register} />
          <Field label="Raison sociale" name="socialReason" register={register} />
          <Field label="Raison sociale (arabe)" name="socialReasonAr" register={register} />
          <Field label="Activité" name="activity" register={register} />
          <Field label="Activité (arabe)" name="activityAr" register={register} />
          <Field label="Adresse de l'activité" name="activityAddress" register={register} />
          <Field label="Adresse de l'activité (arabe)" name="activityAddressAr" register={register} />
        </Section>

        <Section title="3. Informations fiscales et administratives">
          <Field label="NIF" name="nif" register={register} />
          <Field label="NIS" name="nis" register={register} />
          <Field label="AI" name="ai" register={register} />
          <Field label="Registre de commerce (RC)" name="rc" register={register} />
          <Field label="Boîte postale (BP)" name="bp" register={register} />
          <Field label="Direction" name="derection" register={register} />
          <Field label="Inspection des impôts" name="inspection" register={register} />
          <Field label="Recette des impôts" name="taxRevenue" register={register} />
          <Field label="Inspection des impôts (arabe)" name="taxInspectionAr" register={register} />
          <Field label="Recette des impôts (arabe)" name="taxRevenueAr" register={register} />
          <Field label="Date d'inscription" name="registrationDate" register={register} type="date" />
        </Section>

        <Section title="4. Informations sociales">
          <Field label="Numéro CASNOS" name="casnos_n" register={register} />
          <Field label="Agence CASNOS" name="casnos_lieu" register={register} />
          <Field
            label="Nouveau mot de passe CASNOS"
            name="casnos_password"
            register={register}
            type="password"
            placeholder="Laisser vide pour conserver le mot de passe actuel"
          />

          <Field label="Numéro CNAS" name="cnas_n" register={register} />
          <Field label="Agence CNAS" name="cnas_lieu" register={register} />
          <Field
            label="Nouveau mot de passe CNAS"
            name="cnas_password"
            register={register}
            type="password"
            placeholder="Laisser vide pour conserver le mot de passe actuel"
          />

          <Field label="Numéro CACOBATPH" name="cacobathph_n" register={register} />
          <Field label="Agence CACOBATPH" name="cacobathph_lieu" register={register} />
          <Field
            label="Nouveau mot de passe CACOBATPH"
            name="cacobathph_password"
            register={register}
            type="password"
            placeholder="Laisser vide pour conserver le mot de passe actuel"
          />
        </Section>

        <Section title="5. Gestion du dossier">
          <Field label="État du dossier" name="fileStatus" register={register} />
          <Field label="Gestionnaire du dossier" name="fileManager" register={register} />
          <Field label="Date d'ouverture du dossier" name="openingDate" register={register} type="date" />
          <Field label="Date de clôture du dossier" name="closingDate" register={register} type="date" />

          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-medium">Observations</label>
            <textarea
              rows={3}
              placeholder="Saisir vos observations..."
              className="w-full rounded-md border bg-background p-3"
              {...register("remark")}
            />
          </div>
        </Section>
      </div>

      <div className="flex items-center gap-3">
        <Checkbox
          checked={watch("isActive") ?? true}
          onCheckedChange={(checked) =>
            setValue("isActive", Boolean(checked), { shouldDirty: true })
          }
        />
        <label className="text-sm font-medium">Client actif</label>
      </div>

      <div className="flex justify-end pt-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Modification..." : "Enregistrer les modifications"}
        </Button>
      </div>
    </form>
  );
}
