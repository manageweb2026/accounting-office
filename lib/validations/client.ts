
import { z } from "zod";

export const clientSchema = z.object({
  // Informations générales
  code_client: z.string().optional(),
  clientType: z.enum(["personne_physique", "personne_morale"]).optional(),

 firstName: z
  .string()
  .min(2, "Le prénom doit contenir au moins 2 caractères."),

lastName: z
  .string()
  .min(2, "Le nom doit contenir au moins 2 caractères."),
  contact: z.string().optional(),
  mobile: z.string().optional(),
  mobile2: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  addressAr: z.string().optional(),
  wilaya: z.string().optional(),
  wilayaAr: z.string().optional(),
  country: z.string().optional(),

  // Informations commerciales
  tradeName: z.string().optional(),
  tradeNameAr: z.string().optional(),
  socialReason: z.string().optional(),
  socialReasonAr: z.string().optional(),
  activity: z.string().optional(),
  activityAr: z.string().optional(),
  activityAddress: z.string().optional(),
  activityAddressAr: z.string().optional(),

  // Informations fiscales
  nif: z.string().optional(),
  nis: z.string().optional(),
  ai: z.string().optional(),
  rc: z.string().optional(),
  bp: z.string().optional(),

  inspection: z.string().optional(),
  derection: z.string().optional(),
  taxRevenue: z.string().optional(),
  taxInspectionAr: z.string().optional(),
  taxRevenueAr: z.string().optional(),
  registrationDate: z.string().optional(),

  // CASNOS
  casnos_n: z.string().optional(),
  casnos_lieu: z.string().optional(),
  casnos_password: z.string().optional(),

  // CNAS
  cnas_n: z.string().optional(),
  cnas_lieu: z.string().optional(),
  cnas_password: z.string().optional(),

  // CACOBATPH
  cacobathph_n: z.string().optional(),
  cacobathph_lieu: z.string().optional(),
  cacobathph_password: z.string().optional(),

  // Gestion du dossier
  fileStatus: z.string().optional(),
  fileManager: z.string().optional(),
  openingDate: z.string().optional(),
  closingDate: z.string().optional(),
  remark: z.string().optional(),

  isActive: z.boolean()
});

export type ClientFormData = z.infer<typeof clientSchema>;
