import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  LuArrowLeft,
  LuFolderKanban,
  LuListChecks,
  LuPencil,
  LuPlus,
  LuSave,
  LuUsers,
} from "react-icons/lu";
import axios from "axios";
import { toast } from "react-toastify";

import apiService from "../../services/apiService";
import { API_ENDPOINTS } from "../../constants/apiUrls";
import Button from "../../shared/Button/Button";
import "../../shared/ui/theme.css";
import FormSection from "../../shared/ui/FormSection/FormSection";
import { TextArea, TextField, Toggle } from "../../shared/ui/Field/Field";
import Select from "../../shared/ui/Select/Select";
import DatePicker from "../../shared/ui/DatePicker/DatePicker";
import MultiSelect from "../../shared/ui/MultiSelect/MultiSelect";
import Modal from "../../shared/ui/Modal/Modal";
import { avatarColor, initials } from "../../shared/ui/avatar";
import type { SelectOption } from "../../shared/ui/types";
import styles from "./CreateProject.module.css";

type Member = { code: string; name: string; is_active: boolean };
type Task = {
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
};

type FormValues = {
  name: string;
  description: string;
  start_date: Date | null;
  end_date: Date | null;
  manager_code: string;
  active: boolean;
};

type Errors = Partial<Record<keyof FormValues, string>>;

const EMPTY: FormValues = {
  name: "",
  description: "",
  start_date: null,
  end_date: null,
  manager_code: "",
  active: true,
};

const validate = (values: FormValues): Errors => {
  const errors: Errors = {};

  const name = values.name.trim();
  if (!name) errors.name = "Project name is required";
  else if (name.length < 3) errors.name = "Use at least 3 characters";
  else if (name.length > 100) errors.name = "Keep it under 100 characters";

  if (!values.start_date) errors.start_date = "Start date is required";
  else if (Number.isNaN(values.start_date.getTime()))
    errors.start_date = "Enter a valid date";

  if (values.end_date) {
    if (Number.isNaN(values.end_date.getTime()))
      errors.end_date = "Enter a valid date";
    else if (values.start_date && values.end_date < values.start_date)
      errors.end_date = "End date must be on or after the start date";
  }

  return errors;
};

/** Dates go to the API as plain YYYY-MM-DD, built from local parts so the
 *  value never shifts a day through a timezone conversion. */
const toApiDate = (date: Date | null): string | null => {
  if (!date || Number.isNaN(date.getTime())) return null;
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const fromApiDate = (value: string | null): Date | null => {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  const parsed = new Date(year, month - 1, day);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const CreateProjectScreen = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === "create";

  const [editing, setEditing] = useState(isNew);
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const [managers, setManagers] = useState<SelectOption[]>([]);
  const [everyone, setEveryone] = useState<SelectOption[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [pendingMembers, setPendingMembers] = useState<string[]>([]);

  const [taskOpen, setTaskOpen] = useState(false);
  const [taskName, setTaskName] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [creatingTask, setCreatingTask] = useState(false);

  const errors = useMemo(() => validate(values), [values]);
  const readOnly = !editing;

  const showError = (field: keyof FormValues) =>
    (touched[field] || submitAttempted) && editing ? errors[field] : undefined;

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((previous) => ({ ...previous, [key]: value }));

  /** Managers for the dropdown, and everyone for the assignment picker. */
  const loadPeople = useCallback(async () => {
    try {
      const response = await apiService.postMethod(API_ENDPOINTS.GET_USER_LIST, {
        variant: "all",
      });
      const users: { name: string; code: string; role: string | null }[] =
        response.data?.data ?? [];
      setManagers(
        users
          .filter((user) => user.role === "Manager" || user.role === "Super Admin")
          .map((user) => ({ label: user.name, value: user.code })),
      );
      setEveryone(users.map((user) => ({ label: user.name, value: user.code })));
    } catch (error) {
      logError(error);
      toast.error("Could not load users");
    }
  }, []);

  const loadProject = useCallback(async () => {
    if (isNew) return;
    setLoading(true);
    try {
      const response = await apiService.getMethodParams(
        API_ENDPOINTS.GET_PROJECT_DETAILS,
        { project_code: id },
      );
      const project = response.data?.data ?? {};
      setValues({
        name: project.name ?? "",
        description: project.description ?? "",
        start_date: fromApiDate(project.start_date),
        end_date: fromApiDate(project.end_date),
        manager_code: project.manager_code ?? "",
        active: Boolean(project.active),
      });
      setMembers(project.user_list ?? []);
      setTasks(project.task_list ?? []);
    } catch (error) {
      logError(error);
      toast.error("Could not load this project");
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => {
    void loadPeople();
  }, [loadPeople]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  /** People not already on the project. */
  const assignable = useMemo(() => {
    const taken = new Set(members.map((member) => member.code));
    return everyone.filter((option) => !taken.has(option.value));
  }, [everyone, members]);

  const handleSave = async () => {
    setSubmitAttempted(true);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        start_date: toApiDate(values.start_date),
        end_date: toApiDate(values.end_date),
        manager_code: values.manager_code || undefined,
        active: values.active,
        ...(isNew ? {} : { project_code: id }),
      };

      if (isNew) {
        const response = await apiService.postMethod(
          API_ENDPOINTS.CREATE_PROJECT,
          payload,
        );
        if (response.data?.status === "error") {
          toast.error(response.data.message || "Could not create the project");
          return;
        }
        toast.success("Project created");
        navigate(`/projects/${response.data.data.code}`);
      } else {
        const response = await apiService.putMethod(
          API_ENDPOINTS.UPDATE_PROJECT,
          payload,
        );
        if (response.data?.status === "error") {
          toast.error(response.data.message || "Could not save the project");
          return;
        }
        toast.success("Project updated");
        setEditing(false);
        setSubmitAttempted(false);
        await loadProject();
      }
    } catch (error) {
      logError(error);
    } finally {
      setSaving(false);
    }
  };

  const handleAssign = async () => {
    if (pendingMembers.length === 0 || isNew) return;
    setAssigning(true);
    try {
      const response = await apiService.postMethod(
        API_ENDPOINTS.MANAGE_USER_PROJECT,
        { user_code: pendingMembers, project_code: id, action: "assign" },
      );
      toast.success(response.data?.message || "Team updated");
      setPendingMembers([]);
      await loadProject();
    } catch (error) {
      logError(error);
      toast.error("Could not assign those users");
    } finally {
      setAssigning(false);
    }
  };

  const handleMemberToggle = async (member: Member) => {
    if (isNew) return;
    // Optimistic flip, reverted below if the request fails.
    const next = !member.is_active;
    setMembers((previous) =>
      previous.map((row) =>
        row.code === member.code ? { ...row, is_active: next } : row,
      ),
    );
    try {
      await apiService.postMethod(API_ENDPOINTS.MANAGE_USER_PROJECT, {
        user_code: [member.code],
        project_code: id,
        is_active: next,
        action: "status_change",
      });
    } catch (error) {
      logError(error);
      toast.error(`Could not update ${member.name}`);
      setMembers((previous) =>
        previous.map((row) =>
          row.code === member.code
            ? { ...row, is_active: member.is_active }
            : row,
        ),
      );
    }
  };

  const handleTaskToggle = async (task: Task) => {
    if (isNew) return;
    // Optimistic flip, reverted below if the request fails.
    const next = !task.is_active;
    setTasks((previous) =>
      previous.map((row) =>
        row.code === task.code ? { ...row, is_active: next } : row,
      ),
    );
    try {
      await apiService.putMethod(API_ENDPOINTS.UPDATE_TASK, {
        task_code: task.code,
        is_active: next,
      });
    } catch (error) {
      logError(error);
      toast.error(`Could not update ${task.name}`);
      setTasks((previous) =>
        previous.map((row) =>
          row.code === task.code
            ? { ...row, is_active: task.is_active }
            : row,
        ),
      );
    }
  };

  const handleCreateTask = async () => {
    const name = taskName.trim();
    if (!name || isNew) return;
    setCreatingTask(true);
    try {
      const response = await apiService.postMethod(API_ENDPOINTS.CREATE_TASK, {
        name,
        description: taskDescription.trim(),
        project_code: id,
      });
      if (response.data?.status === "error") {
        toast.error(response.data.message || "Could not create the task");
        return;
      }
      toast.success("Task added");
      setTaskOpen(false);
      setTaskName("");
      setTaskDescription("");
      await loadProject();
    } catch (error) {
      logError(error);
    } finally {
      setCreatingTask(false);
    }
  };

  const activeMembers = members.filter((member) => member.is_active).length;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.back}
          onClick={() => navigate("/projects")}
          aria-label="Back to projects"
        >
          <LuArrowLeft size={16} />
        </button>

        <div className={styles.headText}>
          <h1 className={styles.title}>
            {isNew ? "New project" : values.name || "Project"}
          </h1>
          <p className={styles.subtitle}>
            {isNew
              ? "Create the project first, then assign a team and add tasks."
              : `${activeMembers} active member${activeMembers === 1 ? "" : "s"} · ${tasks.length} task${tasks.length === 1 ? "" : "s"}`}
          </p>
        </div>

        {!isNew && !editing && (
          <Button
            variant="secondary"
            label="Edit"
            leftIcon={<LuPencil size={14} />}
            onClick={() => setEditing(true)}
            sx={{ fontSize: "12px", padding: "9px 14px" }}
          />
        )}
      </header>

      {/* Two columns once the project exists: details on the left, team and
          tasks on the right. Create mode has neither, so it stays single. */}
      <div className={`${styles.layout} ${isNew ? "" : styles.layoutSplit}`}>
        <div className={styles.column}>
          <FormSection
            title="Project details"
            description="Name, owner and the window people can log time against."
            icon={LuFolderKanban}
          >
            <TextField
              label="Project name"
              value={values.name}
              onChange={(value) => setField("name", value)}
              onBlur={() => setTouched((t) => ({ ...t, name: true }))}
              placeholder="e.g. Veltrix VMS"
              error={showError("name")}
              required
              readOnly={readOnly}
              disabled={loading || saving}
              maxLength={100}
            />
            <Select
              label="Manager"
              value={values.manager_code}
              onChange={(value) => setField("manager_code", value)}
              options={managers}
              placeholder={managers.length ? "Select a manager" : "Loading…"}
              hint="Managers and admins can approve this project's timesheets."
              readOnly={readOnly}
              disabled={loading || saving || managers.length === 0}
            />
            <DatePicker
              label="Start date"
              value={values.start_date}
              onChange={(value) => {
                setField("start_date", value);
                setTouched((t) => ({ ...t, start_date: true }));
              }}
              max={values.end_date}
              error={showError("start_date")}
              readOnly={readOnly}
              disabled={loading || saving}
            />
            <DatePicker
              label="End date"
              value={values.end_date}
              onChange={(value) => {
                setField("end_date", value);
                setTouched((t) => ({ ...t, end_date: true }));
              }}
              min={values.start_date}
              error={showError("end_date")}
              readOnly={readOnly}
              disabled={loading || saving}
              align="right"
            />
            <Toggle
              label="Project status"
              checked={values.active}
              onChange={(value) => setField("active", value)}
              hint="Inactive projects stop accepting new time entries."
              readOnly={readOnly}
              disabled={loading || saving}
            />
          </FormSection>

          <FormSection
            title="Description"
            description="Context for whoever logs time here."
            icon={LuListChecks}
            single
          >
            <TextArea
              label="Description"
              value={values.description}
              onChange={(value) => setField("description", value)}
              placeholder="What is this project about?"
              rows={4}
              readOnly={readOnly}
              disabled={loading || saving}
              maxLength={2000}
            />
          </FormSection>

          {editing && (
            <div className={styles.actions}>
              <div className={styles.actionsButtons}>
                <Button
                  variant="tertiary"
                  label="Cancel"
                  onClick={() => {
                    if (isNew) navigate("/projects");
                    else {
                      setEditing(false);
                      setSubmitAttempted(false);
                      void loadProject();
                    }
                  }}
                  disabled={saving}
                  sx={{ fontSize: "13px", padding: "10px 16px" }}
                />
                <Button
                  variant="primary"
                  label={saving ? "Saving…" : isNew ? "Create project" : "Save changes"}
                  leftIcon={<LuSave size={14} />}
                  onClick={handleSave}
                  disabled={saving || loading}
                  sx={{ fontSize: "13px", padding: "10px 18px" }}
                />
              </div>
            </div>
          )}

          {/* Team and tasks need a project_code, so they only exist once saved. */}
          {isNew && (
            <p className={styles.deferred}>
              Team assignment and tasks become available once the project is
              created.
            </p>
          )}

          {!isNew && (
            <FormSection
              title="Tasks"
              description="What people pick when logging hours on this project."
              icon={LuListChecks}
              single
              action={
                <Button
                  variant="secondary"
                  label="Add task"
                  leftIcon={<LuPlus size={14} />}
                  onClick={() => setTaskOpen(true)}
                  sx={{ fontSize: "12px", padding: "8px 13px" }}
                />
              }
            >
              {tasks.length === 0 ? (
                <p className={styles.empty}>
                  No tasks yet. People need at least one to log time.
                </p>
              ) : (
                <ul className={styles.taskList}>
                  {tasks.map((task) => (
                    <li key={task.code} className={styles.taskRow}>
                      <span className={styles.taskText}>
                        <span className={styles.taskName}>{task.name}</span>
                        <span className={styles.taskDesc}>
                          {task.description?.trim() || "No description"}
                        </span>
                      </span>
                      <span
                        className={`${styles.memberState} ${
                          task.is_active ? styles.stateOn : styles.stateOff
                        }`}
                      >
                        {task.is_active ? "Active" : "Disabled"}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={task.is_active}
                        aria-label={`Toggle ${task.name}`}
                        title={
                          task.is_active
                            ? "Disable: hides it from the task picker"
                            : "Enable: people can log time against it again"
                        }
                        className={`${styles.switch} ${
                          task.is_active ? styles.switchOn : ""
                        }`}
                        onClick={() => handleTaskToggle(task)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </FormSection>
          )}
          </div>

        {!isNew && (
          <div className={`${styles.column} ${styles.columnSticky}`}>
            <FormSection
              title="Team"
              description={
                members.length === 0
                  ? "Only assigned people can log time against this project."
                  : `${activeMembers} of ${members.length} active. Only assigned people can log time here.`
              }
              icon={LuUsers}
              single
            >
              <div className={styles.assignRow}>
                <MultiSelect
                  label="Add members"
                  options={assignable}
                  value={pendingMembers}
                  onChange={setPendingMembers}
                  placeholder={
                    assignable.length ? "Pick people to add" : "Everyone is assigned"
                  }
                  disabled={assigning || assignable.length === 0}
                />
                <Button
                  variant="primary"
                  label={assigning ? "Adding…" : "Add to project"}
                  leftIcon={<LuPlus size={14} />}
                  onClick={handleAssign}
                  disabled={assigning || pendingMembers.length === 0}
                  sx={{ fontSize: "12px", padding: "11px 16px" }}
                />
              </div>

              {members.length === 0 ? (
                <p className={styles.empty}>Nobody is assigned yet.</p>
              ) : (
                <ul className={styles.memberList}>
                  {members.map((member) => (
                    <li key={member.code} className={styles.memberRow}>
                      <span
                        className={styles.avatar}
                        style={{ background: avatarColor(member.name) }}
                        aria-hidden
                      >
                        {initials(member.name)}
                      </span>
                      <span className={styles.memberName}>{member.name}</span>
                      <span
                        className={`${styles.memberState} ${
                          member.is_active ? styles.stateOn : styles.stateOff
                        }`}
                      >
                        {member.is_active ? "Active" : "Paused"}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={member.is_active}
                        aria-label={`Toggle ${member.name}`}
                        className={`${styles.switch} ${
                          member.is_active ? styles.switchOn : ""
                        }`}
                        onClick={() => handleMemberToggle(member)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </FormSection>

          </div>
        )}
      </div>

      <Modal
        open={taskOpen}
        title="Add task"
        subtitle={values.name ? `For ${values.name}` : undefined}
        onClose={() => setTaskOpen(false)}
        busy={creatingTask}
        footer={
          <>
            <Button
              variant="secondary"
              label="Cancel"
              onClick={() => setTaskOpen(false)}
              disabled={creatingTask}
            />
            <Button
              variant="primary"
              label={creatingTask ? "Adding…" : "Add task"}
              onClick={handleCreateTask}
              disabled={creatingTask || taskName.trim().length < 2}
            />
          </>
        }
      >
        <div className={styles.modalBody}>
          <TextField
            label="Task name"
            value={taskName}
            onChange={setTaskName}
            placeholder="e.g. Code review"
            required
            disabled={creatingTask}
            maxLength={100}
            hint="At least 2 characters."
          />
          <TextArea
            label="Description"
            value={taskDescription}
            onChange={setTaskDescription}
            placeholder="Optional"
            rows={3}
            disabled={creatingTask}
            maxLength={500}
          />
        </div>
      </Modal>
    </div>
  );
};

const logError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    console.error("Project form error:", error.response?.data ?? error.message);
  } else {
    console.error("Unexpected project form error:", error);
  }
};

export default CreateProjectScreen;
