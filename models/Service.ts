
import { Schema, model, models } from "mongoose";

const ServiceSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    direction: {
      type: String,
      default: "",
      trim: true,
    },

    // التواريخ بصيغة YYYY-MM-DD
    date_recurent: {
      type: String,
      default: "",
    },

    date_limite: {
      type: String,
      default: "",
    },

    // الأسعار الستة
    Prix_Traitement_chifré: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    Prix_Traitement_néant: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    Prix_secretaireC: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    Prix_secretaireN: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    Prix_service_Agent: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    Prix_Agent: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    // هل الخدمة دورية؟
    isRecurring: {
      type: Boolean,
      default: false,
    },

    // نوع الدورية
    recurrence: {
      type: String,
      enum: [
        "mensuel",
        "trimestriel",
        "semestriel",
        "annuel",
        "ponctuel",
      ],
      default: null,
    },

    // حالة الخدمة
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Service =
  models.Service || model("Service", ServiceSchema);

export default Service;
