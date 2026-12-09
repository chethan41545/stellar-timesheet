import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  LuArrowLeft,
  LuCircleAlert,
  LuIdCard,
  LuMail,
  LuPencil,
  LuSave,
  LuShieldCheck,
  LuUser,
} from "react-icons/lu";
import axios from "axios";
import { toast } from "react-toastify";

import apiService from "../../services/apiService";
import { API_ENDPOINTS } from "../../constants/apiUrls";
import Button from "../../shared/Button/Button";
import "../../shared/ui/theme.css";
import FormSection from "../../shared/ui/FormSection/FormSection";
import { TextField, Toggle } from "../../shared/ui/Field/Field";
import Select from "../../shared/ui/Select/Select";
import { avatarColor, initials } from "../../shared/ui/avatar";
import type { SelectOption } from "../../shared/ui/types";
import styles from "./UserCreation.module.css";

type Mode = "create" | "view" | "edit";

type FormValues = {
  name: string;
  email: string;
  role: string;
  is_active: boolean;
};

type Errors = Partial<Record<keyof FormValues, string>>;

const EMPTY: FormValues = {
  name: "",
  email: "",
  role: "",
  is_active: true,
};

const EMAIL_DOMAIN = "@stellarit.com";

const validate = (values: FormValues): Errors => {
  const errors: Errors = {};

  const name = values.name.trim();
  if (!name) errors.name = "Name is required";
  else if (name.length < 3) errors.name = "Use at least 3 characters";
  else if (name.length > 50) errors.name = "Keep it under 50 characters";

  const email = values.email.trim();
  if (!email) errors.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.email = "Enter a valid email address";
  else if (!email.toLowerCase().endsWith(EMAIL_DOMAIN))
    errors.email = `Must be a ${EMAIL_DOMAIN} address`;

  if (!values.role) errors.role = "Pick a role";

  return errors;
};

const UserForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const isNew = !id || id === "create";
  const [mode, setMode] = useState<Mode>(isNew ? "create" : "view");

  const [values, setValues] = useState<FormValues>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [roles, setRoles] = useState<SelectOption[]>([]);
  const [meta, setMeta] = useState<{ org_name?: string; created_at?: string }>({});
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const errors = useMemo(() => validate(values), [values]);
  const readOnly = mode === "view";

  const showError = (field: keyof FormValues) =>
    (touched[field] || submitAttempted) && !readOnly ? errors[field] : undefined;

  useEffect(() => {
    let cancelled = false;
    apiService
      .getMethod(API_ENDPOINTS.GET_USER_ROLES)
      .then((response) => {
        if (cancelled) return;
        setRoles(
          (response.data?.data ?? []).map(
            (role: { value: string; label: string }) => ({
              value: role.value,
              label: role.label,
            }),
          ),
        );
      })
      .catch(logError);
    return () => {
      cancelled = true;
    };
  }, []);

  const loadUser = useCallback(async () => {
    if (isNew) return;
    setLoading(true);
    try {
      const response = await apiService.postMethod(
        API_ENDPOINTS.GET_USER_DETAILS,
        { user_code: id },
      );
      const user = response.data?.data ?? {};
      setValues({
        name: user.name ?? "",
        email: user.email ?? "",
        role: user.role_code ?? "",
        is_active: Boolean(user.is_active),
      });
      setMeta({ org_name: user.org_name, created_at: user.created_at });
    } catch (error) {
      logError(error);
      toast.error("Could not load this user");
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async () => {
    setSubmitAttempted(true);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      if (mode === "create") {
        const response = await apiService.postMethod(
          API_ENDPOINTS.CREATE_USER,
          {
            name: values.name.trim(),
            email: values.email.trim(),
            role: values.role,
            is_active: values.is_active,
          },
        );
        if (response.data?.status === "error") {
          toast.error(response.data.message || "Could not create the user");
          return;
        }
        toast.success("User created. A welcome email is on its way.");
        navigate("/users");
        return;
      }

      const response = await apiService.putMethod(API_ENDPOINTS.UPDATE_USER, {
        user_code: id,
        name: values.name.trim(),
        email: values.email.trim(),
        role: values.role,
        is_active: values.is_active,
      });
      if (response.data?.status === "error") {
        toast.error(response.data.message || "Could not save the changes");
        return;
      }
      toast.success("User updated");
      setMode("view");
      setSubmitAttempted(false);
      setTouched({});
      await loadUser();
    } catch (error) {
      logError(error);
    } finally {
      setSaving(false);
    }
  };

  const roleLabel =
    roles.find((role) => role.value === values.role)?.label ?? "";

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.back}
          onClick={() => navigate("/users")}
          aria-label="Back to users"
        >
          <LuArrowLeft size={16} />
        </button>

        <div className={styles.headText}>
          <h1 className={styles.title}>
            {mode === "create" ? "Add user" : values.name || "User"}
          </h1>
          <p className={styles.subtitle}>
            {mode === "create"
              ? "A temporary password is generated and emailed to the new user."
              : [roleLabel, meta.org_name].filter(Boolean).join(" · ") ||
                "User details"}
          </p>
        </div>

        {mode === "view" && (
          <Button
            variant="secondary"
            label="Edit"
            leftIcon={<LuPencil size={14} />}
            onClick={() => setMode("edit")}
            sx={{ fontSize: "12px", padding: "9px 14px" }}
          />
        )}
      </header>

      {mode === "edit" && (
        <div className={styles.notice}>
          <LuCircleAlert size={15} className={styles.noticeIcon} />
          <span>
            Changing the email address also changes how this person signs in.
            You cannot deactivate your own account or change your own role.
          </span>
        </div>
      )}

      {!isNew && (
        <div className={styles.identity}>
          <span
            className={styles.avatar}
            style={{ background: avatarColor(values.name || "?") }}
            aria-hidden
          >
            {initials(values.name || "?")}
          </span>
          <div>
            <p className={styles.identityName}>{values.name || "—"}</p>
            <p className={styles.identityMeta}>
              {values.email || "—"}
              {meta.created_at && ` · added ${meta.created_at}`}
            </p>
          </div>
          <span
            className={`${styles.statusTag} ${
              values.is_active ? styles.statusOn : styles.statusOff
            }`}
          >
            <span className={styles.statusDot} aria-hidden />
            {values.is_active ? "Active" : "Inactive"}
          </span>
        </div>
      )}

      <div className={styles.sections}>
        <FormSection
          title="Identity"
          description="How this person is shown across timesheets and reports."
          icon={LuIdCard}
        >
          <TextField
            label="Full name"
            value={values.name}
            onChange={(value) => setField("name", value)}
            onBlur={() => setTouched((t) => ({ ...t, name: true }))}
            placeholder="e.g. Priya Sharma"
            error={showError("name")}
            required
            readOnly={readOnly}
            disabled={loading || saving}
            maxLength={50}
          />
          <TextField
            label="Work email"
            type="email"
            value={values.email}
            onChange={(value) => setField("email", value)}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            placeholder={`name${EMAIL_DOMAIN}`}
            error={showError("email")}
            hint={`Must end in ${EMAIL_DOMAIN}. The login invite goes here.`}
            required
            readOnly={readOnly}
            disabled={loading || saving}
          />
        </FormSection>

        <FormSection
          title="Access"
          description="The role decides what this user can see and approve."
          icon={LuShieldCheck}
        >
          <Select
            label="Role"
            value={values.role}
            onChange={(value) => {
              setField("role", value);
              // The dropdown commits on click, so there is no blur to wait for.
              setTouched((t) => ({ ...t, role: true }));
            }}
            options={roles}
            placeholder={roles.length ? "Select a role" : "Loading roles…"}
            error={showError("role")}
            required
            readOnly={readOnly}
            disabled={loading || saving || roles.length === 0}
          />
          <Toggle
            label="Account status"
            checked={values.is_active}
            onChange={(value) => setField("is_active", value)}
            hint="Inactive users keep their history but cannot sign in."
            readOnly={readOnly}
            disabled={loading || saving}
          />
        </FormSection>
      </div>

      {!readOnly && (
        <footer className={styles.actions}>
          {mode === "create" && (
            <span className={styles.actionsHint}>
              <LuMail size={13} />
              The welcome email includes a temporary password.
            </span>
          )}
          <div className={styles.actionsButtons}>
            <Button
              variant="tertiary"
              label="Cancel"
              onClick={() => {
                if (mode === "create") {
                  navigate("/users");
                  return;
                }
                // Discard edits by reloading the saved record.
                setMode("view");
                setSubmitAttempted(false);
                setTouched({});
                void loadUser();
              }}
              disabled={saving}
              sx={{ fontSize: "13px", padding: "10px 16px" }}
            />
            <Button
              variant="primary"
              label={
                saving
                  ? mode === "create"
                    ? "Creating…"
                    : "Saving…"
                  : mode === "create"
                    ? "Create user"
                    : "Save changes"
              }
              leftIcon={
                mode === "create" ? <LuUser size={14} /> : <LuSave size={14} />
              }
              onClick={handleSubmit}
              disabled={saving || loading}
              sx={{ fontSize: "13px", padding: "10px 18px" }}
            />
          </div>
        </footer>
      )}
    </div>
  );
};

const logError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    console.error("User form error:", error.response?.data ?? error.message);
  } else {
    console.error("Unexpected user form error:", error);
  }
};

export default UserForm;
