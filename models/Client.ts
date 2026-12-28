
import { Schema, models, model } from "mongoose";

const ClientSchema = new Schema(
  {
    // 1. Informations générales
    code_client: {
      type: String,
      default: "",
      trim: true,
    },

    clientType: {
      type: String,
      enum: ["personne_physique", "personne_morale"],
      default: "personne_physique",
    },

    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
    },

    contact: { type: String, default: "" },
    mobile: { type: String, default: "" },
    mobile2: { type: String, default: "" },
    email: { type: String, default: "" },

    address: { type: String, default: "" },
    addressAr: { type: String, default: "" },
    wilaya: { type: String, default: "" },
    wilayaAr: { type: String, default: "" },
    country: { type: String, default: "Algérie" },

    // 2. Informations commerciales et juridiques
    tradeName: { type: String, default: "" },
    tradeNameAr: { type: String, default: "" },

    socialReason: { type: String, default: "" },
    socialReasonAr: { type: String, default: "" },

    activity: { type: String, default: "" },
    activityAr: { type: String, default: "" },

    activityAddress: { type: String, default: "" },
    activityAddressAr: { type: String, default: "" },

    nif: { type: String, default: "" },
    nis: { type: String, default: "" },
    ai: { type: String, default: "" },
    rc: { type: String, default: "" },
    bp: { type: String, default: "" },

    // 3. Informations fiscales
    inspection: { type: String, default: "" },
    derection: { type: String, default: "" },

    taxRevenue: { type: String, default: "" },
    taxInspectionAr: { type: String, default: "" },
    taxRevenueAr: { type: String, default: "" },

    registrationDate: {
      type: Date,
      default: null,
    },

    // 4. Informations sociales
    casnos_n: { type: String, default: "" },
    casnos_lieu: { type: String, default: "" },
    casnos_password: { type: String, default: "" },

    cnas_n: { type: String, default: "" },
    cnas_lieu: { type: String, default: "" },
    cnas_password: { type: String, default: "" },

    cacobathph_n: { type: String, default: "" },
    cacobathph_lieu: { type: String, default: "" },
    cacobathph_password: { type: String, default: "" },

    // 5. Gestion du dossier
    fileStatus: { type: String, default: "" },
    fileManager: { type: String, default: "" },

    openingDate: {
      type: Date,
      default: null,
    },

    closingDate: {
      type: Date,
      default: null,
    },

    remark: { type: String, default: "" },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index pour accélérer les recherches
ClientSchema.index({ code_client: 1 });
ClientSchema.index({ nif: 1 });
ClientSchema.index({ nis: 1 });
ClientSchema.index({ lastName: 1, firstName: 1 });

export default models.Client || model("Client", ClientSchema);
