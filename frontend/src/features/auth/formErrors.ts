import { ApiError, NETWORK_ERROR } from "../../api/client";

export type AuthField = "email" | "password" | "display_name";

/** Formun altında ve alanların altında gösterilecek hatalar. */
export interface FormErrors {
  form: string | null;
  fields: Partial<Record<AuthField, string>>;
}

const RULE_FIELDS: Record<string, AuthField> = { "R-01": "email", "R-02": "password" };
const FIELDS: readonly AuthField[] = ["email", "password", "display_name"];

/**
 * Backend hatasını forma yerleştirir (AC-01.3): kural ihlali (R-01, R-02) ve "zaten kayıtlı"
 * (409) ilgili alanın altına, Pydantic'in 422 ayrıntıları (`body.display_name`) kendi alanına,
 * geri kalanı formun altına.
 */
export function toFormErrors(error: unknown): FormErrors {
  if (!(error instanceof ApiError)) {
    return { form: "Beklenmeyen bir hata oluştu. / Something went wrong.", fields: {} };
  }
  if (error.code === NETWORK_ERROR) {
    return { form: "Sunucuya ulaşılamadı. / Cannot reach the server.", fields: {} };
  }
  if (error.status === 409) {
    return { form: null, fields: { email: error.message } };
  }
  const ruleField = error.rule === null ? undefined : RULE_FIELDS[error.rule];
  if (ruleField !== undefined) {
    return { form: null, fields: { [ruleField]: error.message } };
  }
  const fields = detailFields(error);
  if (Object.keys(fields).length > 0) {
    return { form: null, fields };
  }
  return { form: error.message, fields: {} };
}

function detailFields(error: ApiError): FormErrors["fields"] {
  const fields: FormErrors["fields"] = {};
  for (const detail of error.details) {
    const name = FIELDS.find((field) => detail.field.split(".").at(-1) === field);
    if (name !== undefined && fields[name] === undefined) {
      fields[name] = detail.message;
    }
  }
  return fields;
}
