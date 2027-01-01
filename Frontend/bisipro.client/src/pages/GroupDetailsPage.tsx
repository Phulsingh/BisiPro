import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ElementType,
  type ReactNode,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlarmClock,
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Gavel,
  Handshake,
  Pencil,
  RefreshCw,
  Repeat2,
  Trophy,
  UserRoundPlus,
  Users,
  Wallet,
} from "lucide-react";
import { AgentCommandDropdown } from "@/components/AgentCommandDropdown";
import { CreateGroupDialog } from "@/components/CerateGroupDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/authContext";
import { BisiType } from "@/enums/enum";
import { normaliseRole } from "@/layouts/NavConfig";
import { cn, formatCurrency, formatDate, formatTime, getInitials } from "@/lib/utils";
import { groupService, type Group } from "@/services/groupService";
import { userService } from "@/services/userService";

const bisiTypeDetails: Record<
  BisiType,
  { label: string; description: string; icon: ElementType; className: string }
> = {
  [BisiType.FixedRotation]: {
    label: "Fixed Rotation",
    description: "Members receive the pool in a pre-set order.",
    icon: Repeat2,
    className: "border-leaf bg-tint text-teal-strong",
  },
  [BisiType.Auction]: {
    label: "Auction",
    description: "Members bid for the monthly pooled amount.",
    icon: Gavel,
    className: "border-blue-200 bg-blue-50 text-blue-700",
  },
  [BisiType.LuckyDraw]: {
    label: "Lucky Draw",
    description: "The recipient is chosen by a monthly draw.",
    icon: Trophy,
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  [BisiType.ManualSelection]: {
    label: "Manual Selection",
    description: "The administrator selects each monthly recipient.",
    icon: Handshake,
    className: "border-purple-200 bg-purple-50 text-purple-700",
  },
};

const InfoRow = ({
  icon: Icon,
  label,
  value,
}: {
  icon: ElementType;
  label: string;
  value: ReactNode;
}) => (
  <div className="flex items-start gap-3">
    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-canvas text-teal">
      <Icon className="size-4" />
    </span>
    <div className="min-w-0">
      <span className="block text-xs font-medium text-ink-subtle">{label}</span>
      <span className="block text-sm font-semibold text-ink">
        {value}
      </span>
    </div>
  </div>
);

const StatCard = ({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: ElementType;
  label: string;
  value: ReactNode;
  accent?: boolean;
}) => (
  <div className="rounded-xl border border-brand bg-surface p-4 shadow-sm">
    <div className="flex items-center gap-2 text-xs font-medium text-ink-subtle">
      <Icon className="size-3.5" />
      <span>{label}</span>
    </div>
    <p
      className={cn(
        "mt-2 text-lg font-bold tracking-tight",
        accent ? "text-teal-strong" : "text-brand-ink",
      )}
    >
      {value}
    </p>
  </div>
);

const GroupDetailsPage = () => {
  const { groupId = "" } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>([]);
  const [assigningAgents, setAssigningAgents] = useState(false);
  const [loadingAssignedAgents, setLoadingAssignedAgents] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const [assignmentNotice, setAssignmentNotice] = useState<string | null>(null);
  const [joiningGroup, setJoiningGroup] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinNotice, setJoinNotice] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editNotice, setEditNotice] = useState<string | null>(null);

  const existingAgentIds = useMemo(() => {
    if (!group) return [];

    const ids = group.agentIds || (group.agentId ? [group.agentId] : []);
    return ids.filter(
      (id) => id && id !== "00000000-0000-0000-0000-000000000000",
    );
  }, [group]);

  const isAdmin = normaliseRole(user?.role) === "admin";
  const isUser = normaliseRole(user?.role) === "user";

  const fetchGroup = useCallback(async () => {
    if (!groupId) {
      setError("No group was selected.");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const response = await groupService.getGroupById(groupId);
      if (response?.isSuccess) setGroup(response.data);
      else setError(response?.error || "Failed to fetch group details.");
    } catch (err: any) {
      console.error("Error fetching group details:", err);
      setError(
        err?.message ||
          "An unexpected error occurred while fetching group details.",
      );
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchGroup();
  }, [fetchGroup]);
  useEffect(() => {
    if (!assignmentDialogOpen || !group) return;

    let cancelled = false;
    setSelectedAgentIds(existingAgentIds);
    setAssignmentError(null);
    setLoadingAssignedAgents(true);

    const loadAssignedAgentIds = async () => {
      try {
        const response = await userService.getAssignedAgentIds(group.groupId);
        if (cancelled) return;

        if (!response?.isSuccess) {
          setAssignmentError(
            response?.error || "Unable to load assigned agents.",
          );
          return;
        }

        setSelectedAgentIds(response.data || []);
      } catch (err: any) {
        if (cancelled) return;
        console.error("Error fetching assigned agents:", err);
        setAssignmentError(err?.message || "Unable to load assigned agents.");
      } finally {
        if (!cancelled) setLoadingAssignedAgents(false);
      }
    };

    void loadAssignedAgentIds();
    return () => {
      cancelled = true;
    };
  }, [assignmentDialogOpen, existingAgentIds, group]);

  const backToGroups = () => navigate("/groups");

  const saveAgentAssignment = async () => {
    if (!group) return;

    try {
      setAssigningAgents(true);
      setAssignmentError(null);
      const response = await groupService.assignAgents(group.groupId, {
        agentIds: selectedAgentIds,
      });

      if (!response?.isSuccess) {
        setAssignmentError(
          response?.error || "Unable to update agent assignments.",
        );
        return;
      }

      setAssignmentDialogOpen(false);
      setAssignmentNotice("Agent assignments updated.");
      void fetchGroup();
    } catch (err: any) {
      console.error("Error assigning agents:", err);
      setAssignmentError(err?.message || "Unable to update agent assignments.");
    } finally {
      setAssigningAgents(false);
    }
  };

  const requestToJoinGroup = async () => {
    if (!group || joiningGroup || group.isRequested || group.isMember) return;

    try {
      setJoiningGroup(true);
      setJoinError(null);
      setJoinNotice(null);

      const response = await groupService.requestToJoinGroup(group.groupId);
      if (!response?.isSuccess) {
        setJoinError(
          response?.error || "Unable to send your request to join this group.",
        );
        return;
      }

      setGroup((currentGroup) =>
        currentGroup
          ? { ...currentGroup, isRequested: true }
          : currentGroup,
      );
      setJoinNotice("Your request to join this group has been sent.");
    } catch (err: any) {
      console.error("Error requesting to join group:", err);
      setJoinError(
        err?.message || "Unable to send your request to join this group.",
      );
    } finally {
      setJoiningGroup(false);
    }
  };

  if (error)
    return (
      <div className="space-y-6">
        <BackButton onClick={backToGroups} />
        <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 p-8 text-center text-red-800">
          <AlertTriangle className="mb-3 size-10 text-red-600" />
          <h1 className="text-lg font-bold">Failed to Load Group Details</h1>
          <p className="mt-1 max-w-md text-sm text-red-700/80">{error}</p>
          <Button
            onClick={fetchGroup}
            variant="outline"
            className="mt-4 rounded-xl border-red-200 bg-surface text-red-800 hover:bg-red-50"
          >
            <RefreshCw className="mr-2 size-4" />
            Try Again
          </Button>
        </div>
      </div>
    );
  if (loading)
    return (
      <div className="space-y-6">
        <BackButton onClick={backToGroups} />
        <div className="rounded-xl border border-brand bg-surface p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 rounded-2xl" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-52" />
              <Skeleton className="h-4 w-72" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-brand bg-surface p-4 shadow-sm"
            >
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-3 h-6 w-32" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-5 rounded-xl border border-brand bg-surface p-6 shadow-sm lg:col-span-2">
            <Skeleton className="h-5 w-40" />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <Skeleton key={item} className="h-10 w-full" />
              ))}
            </div>
          </div>
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  if (!group)
    return (
      <div className="space-y-6">
        <BackButton onClick={backToGroups} />
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface p-12 text-center shadow-sm">
          <Users className="mb-4 size-9 text-teal" />
          <h1 className="text-lg font-bold text-brand-ink">Group not found</h1>
          <p className="mt-1 text-sm text-ink-muted">
            This group may have been removed from the workspace.
          </p>
          <Button
            onClick={backToGroups}
            variant="outline"
            className="mt-6 rounded-xl border-border text-teal"
          >
            Back to Groups
          </Button>
        </div>
      </div>
    );

  const type =
    bisiTypeDetails[group.bisiType] || bisiTypeDetails[BisiType.FixedRotation];
  const TypeIcon = type.icon;
  return (
    <div className="space-y-6">
      <BackButton onClick={backToGroups} />
      <CreateGroupDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        group={group}
        onSuccess={() => {
          setEditNotice("Group details updated.");
          void fetchGroup();
        }}
      />
      <section className="relative overflow-hidden rounded-xl border border-brand bg-surface p-6 shadow-sm">
        <div className="absolute inset-y-0 left-0 w-1.5 bg-primary" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-leaf/60 bg-tint/70 text-lg font-bold text-teal-strong">
              {getInitials(group.groupName)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-page-title font-bold tracking-tight text-brand-ink">
                  {group.groupName}
                </h1>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold",
                    group.isActive
                      ? "border-leaf bg-tint text-teal-strong"
                      : "border-gray-200 bg-gray-100 text-gray-500",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      group.isActive ? "bg-primary" : "bg-gray-400",
                    )}
                  />
                  {group.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
                {group.description ||
                  "No description has been added for this savings group."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold",
                type.className,
              )}
            >
              <TypeIcon className="size-4" />
              {type.label}
            </span>
            {isUser && (
              <Button
                onClick={requestToJoinGroup}
                disabled={joiningGroup || group.isRequested || group.isMember}
                className="h-9 cursor-pointer gap-2 rounded-xl bg-primary px-3 font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed"
              >
                {joiningGroup ? (
                  <RefreshCw className="size-4 animate-spin" />
                ) : (
                  <UserRoundPlus className="size-4" />
                )}
                {joiningGroup
                  ? "Sending..."
                  : group.isMember
                    ? "Joined"
                    : group.isRequested
                    ? "Request sent"
                    : "Join Group"}
              </Button>
            )}
            {isAdmin && (
              <>
                <Button
                  onClick={() => {
                    setEditNotice(null);
                    setEditDialogOpen(true);
                  }}
                  className="h-9 cursor-pointer gap-2 rounded-xl border border-teal bg-surface px-3 font-semibold text-teal-strong hover:bg-tint"
                >
                  <Pencil className="size-4" />
                  Edit Group
                </Button>
                <Button
                  onClick={() => {
                    setAssignmentNotice(null);
                    setAssignmentDialogOpen(true);
                  }}
                  className="h-9 cursor-pointer gap-2 rounded-xl bg-primary px-3 font-semibold text-white hover:bg-primary-hover"
                >
                  <UserRoundPlus className="size-4" />
                  Assign Group
                </Button>
              </>
            )}
          </div>
        </div>
      </section>
      {assignmentNotice && (
        <div
          className="flex items-center gap-2 rounded-xl border border-leaf bg-tint/70 px-4 py-3 text-sm font-medium text-teal-strong"
          role="status"
        >
          <CheckCircle2 className="size-4" />
          {assignmentNotice}
        </div>
      )}
      {editNotice && (
        <div
          className="flex items-center gap-2 rounded-xl border border-leaf bg-tint/70 px-4 py-3 text-sm font-medium text-teal-strong"
          role="status"
        >
          <CheckCircle2 className="size-4" />
          {editNotice}
        </div>
      )}
      {joinNotice && (
        <div
          className="flex items-center gap-2 rounded-xl border border-leaf bg-tint/70 px-4 py-3 text-sm font-medium text-teal-strong"
          role="status"
        >
          <CheckCircle2 className="size-4" />
          {joinNotice}
        </div>
      )}
      {joinError && (
        <div
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/50 px-4 py-3 text-sm font-medium text-red-800"
          role="alert"
        >
          <AlertTriangle className="size-4 text-red-600" />
          {joinError}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Wallet}
          label="Monthly contribution"
          value={formatCurrency(group.monthlyAmount)}
          accent
        />
        <StatCard
          icon={Users}
          label="Member capacity"
          value={`${group.totalMembers} members`}
        />
        <StatCard
          icon={CalendarRange}
          label="Duration"
          value={`${group.durationInMonths} months`}
        />
        <StatCard
          icon={CircleDollarSign}
          label="Estimated pool"
          value={formatCurrency(group.monthlyAmount * group.totalMembers)}
        />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-brand bg-surface p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-brand-ink">
              Group schedule
            </h2>
            <span className="text-xs text-ink-subtle">
              Key dates and collection settings
            </span>
          </div>
          <div className="mt-4 h-px bg-border-soft" />
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <InfoRow
              icon={CalendarDays}
              label="Start date"
              value={formatDate(group.startDate)}
            />
            <InfoRow
              icon={CalendarRange}
              label="End date"
              value={group.endDate ? formatDate(group.endDate) : "Not set"}
            />
            <InfoRow
              icon={Clock3}
              label="Collection day"
              value={`Day ${group.collectionDay} of each month`}
            />
            {group.bisiType === BisiType.Auction && (
              <InfoRow
                icon={Gavel}
                label="Auction day"
                value={
                  group.auctionDay
                    ? `Day ${group.auctionDay} of each month`
                    : "Not set"
                }
              />
            )}
            <InfoRow
              icon={AlarmClock}
              label="Chitti time"
              value={group.chittiTime ? formatTime(group.chittiTime) : "Not set"}
            />
          </div>
        </section>
        <section className="rounded-xl border border-brand bg-surface p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-10 items-center justify-center rounded-xl border",
                type.className,
              )}
            >
              <TypeIcon className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-brand-ink">
                {type.label}
              </h2>
              <p className="text-xs text-ink-subtle">Payout method</p>
            </div>
          </div>
          <p className="mt-5 text-sm leading-6 text-ink-muted">
            {type.description}
          </p>
          <div className="mt-5 rounded-xl border border-border bg-canvas/60 p-4">
            <span className="block text-xs font-medium text-ink-subtle">
              Group status
            </span>
            <span className="mt-1 block text-sm font-bold text-ink">
              {group.isActive
                ? "Currently accepting activity"
                : "Currently inactive"}
            </span>
          </div>
        </section>
      </div>
      <section className="rounded-xl border border-brand bg-surface p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-brand-ink">Payment terms</h2>
          <span className="text-xs text-ink-subtle">
            Applied to overdue collections
          </span>
        </div>
        <div className="mt-4 h-px bg-border-soft" />
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <InfoRow
            icon={Wallet}
            label="Monthly contribution"
            value={formatCurrency(group.monthlyAmount)}
          />
          <InfoRow
            icon={CircleDollarSign}
            label="Late fee"
            value={formatCurrency(group.lateFee)}
          />
          <InfoRow
            icon={Clock3}
            label="Grace period"
            value={`${group.gracePeriod} day${group.gracePeriod === 1 ? "" : "s"}`}
          />
        </div>
      </section>
      <Dialog
        open={assignmentDialogOpen}
        onOpenChange={setAssignmentDialogOpen}
      >
        {assignmentDialogOpen && (
          <DialogContent className="max-w-[calc(100%-2rem)] gap-0 overflow-hidden p-0 sm:max-w-xl">
            <DialogHeader className="border-b border-border-faint px-6 pt-6 pb-5">
              <DialogTitle className="text-lg font-bold text-ink">
                Assign agents
              </DialogTitle>
              <DialogDescription className="leading-5 text-ink-muted">
                Choose the agents who can manage {group.groupName}. Selected
                agents are kept checked when you reopen this group.
              </DialogDescription>
            </DialogHeader>
            <div className="px-6 py-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-ink-soft">
                  Available agents
                </span>
                <span className="rounded-full bg-tint px-2.5 py-1 text-xs font-bold text-teal-strong">
                  {selectedAgentIds.length} selected
                </span>
              </div>
              <AgentCommandDropdown
                value={selectedAgentIds}
                onValueChange={setSelectedAgentIds}
                disabled={assigningAgents || loadingAssignedAgents}
              />
              {assignmentError && (
                <p
                  className="mt-3 text-sm font-medium text-red-600"
                  role="alert"
                >
                  {assignmentError}
                </p>
              )}
            </div>
            <DialogFooter className="m-0 flex-row items-center justify-end gap-3 border-border-faint bg-field px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAssignmentDialogOpen(false)}
                disabled={assigningAgents}
                className="h-10 cursor-pointer rounded-xl border-border px-4 text-ink-soft hover:bg-muted"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={saveAgentAssignment}
                disabled={assigningAgents || loadingAssignedAgents}
                className="h-10 cursor-pointer gap-2 rounded-xl bg-primary px-4 font-semibold text-white hover:bg-primary-hover"
              >
                {(assigningAgents || loadingAssignedAgents) && (
                  <RefreshCw className="size-4 animate-spin" />
                )}
                {assigningAgents
                  ? "Saving…"
                  : loadingAssignedAgents
                    ? "Loading…"
                    : "Save assignment"}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
};

const BackButton = ({ onClick }: { onClick: () => void }) => (
  <Button
    variant="ghost"
    onClick={onClick}
    className="-ml-2 flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2 text-ink-muted hover:bg-tint hover:text-teal"
  >
    <ArrowLeft className="size-4" />
    <span>Back to Groups</span>
  </Button>
);

export default GroupDetailsPage;
