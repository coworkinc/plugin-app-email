"use client";

import { confirmDestructive, confirmDialog } from "@mailflare/plugin-sdk/host/components/ui/confirm-dialog";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Plus, RefreshCw, Send, Trash2 } from "@mailflare/plugin-sdk/host/components/icons";
import { useLanguage } from "@mailflare/plugin-sdk/host/components/language-provider";
import { Badge } from "@mailflare/plugin-sdk/host/components/ui/badge";
import { Button } from "@mailflare/plugin-sdk/host/components/ui/button";
import { Card, CardContent } from "@mailflare/plugin-sdk/host/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@mailflare/plugin-sdk/host/components/ui/dialog";
import { Input } from "@mailflare/plugin-sdk/host/components/ui/input";
import { Label } from "@mailflare/plugin-sdk/host/components/ui/label";
import { Switch } from "@mailflare/plugin-sdk/host/components/ui/switch";
import { SectionRowSkeleton } from "@mailflare/plugin-sdk/host/components/page-skeletons";
import type { Webhook, WebhookEvent } from "./types";
import {
	WEBHOOK_EVENTS,
	createWebhook,
	deleteWebhook,
	fetchWebhooks,
	testWebhook,
	updateWebhook,
} from "./utils";
import { WebhookDeliveries } from "./deliveries";
import { useSecurityStatus } from "@mailflare/plugin-sdk/host/components/settings/security-status-store";
import { StepUpDialog } from "@mailflare/plugin-sdk/host/components/settings/step-up-dialog";
import { ClientRequestError } from "@mailflare/plugin-sdk/host/lib/http/client-error";
import { Checkbox } from "@mailflare/plugin-sdk/host/components/ui/checkbox";
import { PageHeader, SectionHeading, Table, TableAction } from "@mailflare/plugin-sdk/host/design-system";
import { WebhookActivity } from "./activity";

export default function WebhooksPage() {
	const { t } = useLanguage();
	const qc = useQueryClient();
	const [dialogOpen, setDialogOpen] = useState(false);
	const [url, setUrl] = useState("");
	const [description, setDescription] = useState("");
	const [maxAttempts, setMaxAttempts] = useState(5);
	const [events, setEvents] = useState<WebhookEvent[]>(WEBHOOK_EVENTS.map((e) => e.value));
	const [secret, setSecret] = useState<string | null>(null);
	const [confirming, setConfirming] = useState(false);
	const { status: securityStatus } = useSecurityStatus();
	const [error, setError] = useState<string | null>(null);
	const [expanded, setExpanded] = useState<string | null>(null);
	const [testResult, setTestResult] = useState<Record<string, string>>({});

	const webhooks = useQuery({ queryKey: ["webhooks"], queryFn: fetchWebhooks });
	const invalidate = () => qc.invalidateQueries({ queryKey: ["webhooks"] });

	const create = useMutation({
		mutationFn: (stepUpToken?: string) => createWebhook({ url, description: description || undefined, events, maxAttempts, ...(stepUpToken ? { stepUpToken } : {}) }),
		onSuccess: (result) => {
			setConfirming(false);
			setSecret(result.secret);
			setUrl("");
			setDescription("");
			setError(null);
			setDialogOpen(false);
			invalidate();
		},
		// Sending message content to an outside URL asks the user to confirm it is them, then retries.
		onError: (e: Error) => {
			if (e instanceof ClientRequestError && e.code === "verification_failed") {
				setError(null);
				setConfirming(true);
			} else setError(e.message);
		},
	});

	// Switching a disabled webhook back on needs the same proof as creating one.
	const [enabling, setEnabling] = useState<Webhook | null>(null);
	const toggle = useMutation({
		mutationFn: ({ hook, stepUpToken }: { hook: Webhook; stepUpToken?: string }) =>
			updateWebhook(hook.id, { enabled: !hook.enabled, ...(stepUpToken ? { stepUpToken } : {}) }),
		onSuccess: () => {
			setError(null);
			setEnabling(null);
			invalidate();
		},
		onError: (e: Error, { hook }) => {
			if (e instanceof ClientRequestError && e.code === "verification_failed") setEnabling(hook);
			else setError(e.message);
		},
	});
	const rotate = useMutation({
		mutationFn: (id: string) => updateWebhook(id, { rotateSecret: true }),
		onSuccess: (result) => {
			setSecret(result.secret ?? null);
			setError(null);
		},
		onError: (cause: Error) => setError(cause.message),
	});

	const remove = useMutation({
		mutationFn: deleteWebhook,
		onSuccess: () => {
			setError(null);
			invalidate();
		},
		onError: (cause: Error) => setError(cause.message),
	});

	const runTest = useMutation({
		mutationFn: testWebhook,
		onSuccess: (result, id) => {
			setTestResult((prev) => ({ ...prev, [id]: result.status }));
			invalidate();
		},
		onError: (e: Error, id) => setTestResult((prev) => ({ ...prev, [id]: e.message })),
	});

	const expandedHook = webhooks.data?.find((hook) => hook.id === expanded);

	function toggleEvent(event: WebhookEvent) {
		setEvents((prev) => (prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event]));
	}

	return (
		<div className="space-y-6">
			<PageHeader title={t("webhooks.title")} description={t("webhooks.description")} primaryAction={<><Button
					onClick={() => {
						setError(null);
						setDialogOpen(true);
					}}
				>
					<Plus className="h-4 w-4" /> {t("webhooks.add")}
				</Button></>} />

			{secret && (
				<Card>
					<CardContent className="pt-6 text-sm">
						<p className="font-medium">{t("webhooks.secretTitle")}</p>
						<p className="mt-1 text-neutral-500">
							{t("webhooks.secretHint", { header: "\u0001" }).split("\u0001").flatMap((part, index) => index === 0 ? [part] : [<code key={index}>X-Email-Platform-Signature</code>, part])}
						</p>
						<code className="mt-2 block break-all rounded-lg bg-neutral-100 p-2 text-xs">
							{secret}
						</code>
						<Button variant="outline" size="sm" className="mt-3" onClick={() => setSecret(null)}>
							{t("webhooks.dismiss")}
						</Button>
					</CardContent>
				</Card>
			)}
			{error && !dialogOpen && <p role="alert" className="text-sm text-red-600">{error}</p>}

			<WebhookActivity />

			{webhooks.isLoading ? (
				<SectionRowSkeleton />
			) : !webhooks.data?.length ? (
				<Card>
					<CardContent className="pt-6 text-sm text-neutral-500">
						{t("webhooks.none")}
					</CardContent>
				</Card>
			) : (
				<Table aria-label={t("webhooks.title")}>
					<thead>
						<tr>
							<th scope="col">{t("webhooks.endpointUrl")}</th>
							<th scope="col">{t("webhooks.events")}</th>
							<th scope="col">{t("webhooks.stat.deliveries")}</th>
							<th scope="col">{t("webhooks.col.status")}</th>
							<th scope="col" className="text-right">{t("common.actions")}</th>
						</tr>
					</thead>
					<tbody>
						{webhooks.data.map((hook) => (
							<tr key={hook.id}>
								<td className="max-w-xs">
									<span className="block truncate font-medium text-fg" title={hook.url}>{hook.url}</span>
									{hook.description && <span className="block truncate text-xs text-fg-muted">{hook.description}</span>}
									{testResult[hook.id] && <span className="block text-xs text-fg-secondary">{t("webhooks.testDelivery", { result: testResult[hook.id] })}</span>}
								</td>
								<td>
									<div className="flex flex-wrap gap-1.5">
										{hook.events.map((event) => <Badge key={event} variant="secondary">{event}</Badge>)}
									</div>
								</td>
								<td className="whitespace-nowrap">
									<span className="block font-medium text-fg">{hook.stats.total}</span>
									<span className="block text-xs text-fg-muted">
										<span className={hook.stats.delivered ? "text-success" : undefined}>{hook.stats.delivered} {t("webhooks.stat.delivered")}</span>
										{hook.stats.pending > 0 && <span className="text-warning"> · {hook.stats.pending} {t("webhooks.stat.inFlight")}</span>}
										{hook.stats.failing > 0 && <span className="text-danger"> · {hook.stats.failing} {t("webhooks.stat.failed")}</span>}
									</span>
								</td>
								<td className="whitespace-nowrap">
									<div className="flex items-center gap-2">
										<Switch
											checked={hook.enabled}
											onCheckedChange={() => toggle.mutate({ hook })}
											aria-label={t(hook.enabled ? "webhooks.toggleLabel.disable" : "webhooks.toggleLabel.enable", { url: hook.url })}
										/>
										<span className="text-xs text-fg-muted">{hook.enabled ? t("webhooks.enabled") : t("webhooks.disabled")}</span>
									</div>
								</td>
								<td className="whitespace-nowrap">
									<div className="flex justify-end gap-1">
										<TableAction
											label={expanded === hook.id ? t("webhooks.hideHistory") : t("webhooks.history")}
											name={hook.url}
											aria-expanded={expanded === hook.id}
											onClick={() => setExpanded(expanded === hook.id ? null : hook.id)}
										>
											<Activity className="h-4 w-4" />
										</TableAction>
										<TableAction label={t("webhooks.test")} name={hook.url} onClick={() => runTest.mutate(hook.id)} disabled={runTest.isPending}>
											<Send className="h-4 w-4" />
										</TableAction>
										<TableAction
											label={t("webhooks.rotate")}
											name={hook.url}
											disabled={rotate.isPending}
											onClick={async () => {
												if (await confirmDialog(t("webhooks.rotateConfirm"))) rotate.mutate(hook.id);
											}}
										>
											<RefreshCw className="h-4 w-4" />
										</TableAction>
										<TableAction
											label={t("common.delete")}
											name={hook.url}
											disabled={remove.isPending}
											onClick={async () => {
												if (await confirmDestructive(t("webhooks.deleteConfirm"))) remove.mutate(hook.id);
											}}
										>
											<Trash2 className="h-4 w-4" />
										</TableAction>
									</div>
								</td>
							</tr>
						))}
					</tbody>
				</Table>
			)}

			{expandedHook && (
				<section className="space-y-2">
					<SectionHeading title={t("webhooks.history")} description={expandedHook.url} />
					<WebhookDeliveries webhookId={expandedHook.id} />
				</section>
			)}

			<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
				<DialogContent className="max-h-[calc(100vh-4rem)] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>{t("webhooks.add")}</DialogTitle>
						<DialogDescription>
							{t("webhooks.addDescription")}
						</DialogDescription>
					</DialogHeader>
					<form
						className="space-y-4"
						onSubmit={(e) => {
							e.preventDefault();
							create.mutate(undefined);
						}}
					>
						<div className="space-y-2">
							<Label htmlFor="hook-url">{t("webhooks.endpointUrl")}</Label>
							<Input
								id="hook-url"
								type="url"
								required
								value={url}
								onChange={(e) => setUrl(e.target.value)}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="hook-description">{t("webhooks.descriptionLabel")}</Label>
							<Input
								id="hook-description"
								value={description}
								placeholder={t("webhooks.optional")}
								onChange={(e) => setDescription(e.target.value)}
							/>
						</div>
						<div className="space-y-2">
							<Label>{t("webhooks.events")}</Label>
							{WEBHOOK_EVENTS.map((event) => (
								<label
									key={event.value}
									className="flex cursor-pointer items-center justify-between rounded-lg border border-neutral-200 px-3 py-2"
								>
									<span>
										<span className="block text-sm font-medium">{t(event.labelKey)}</span>
										<span className="block text-xs text-neutral-500">{t(event.hintKey)}</span>
									</span>
									<Checkbox
										checked={events.includes(event.value)}
										onChange={() => toggleEvent(event.value)}
									/>
								</label>
							))}
						</div>
						<div className="space-y-2">
							<Label htmlFor="hook-attempts">{t("webhooks.stat.maxAttempts")}</Label>
							<Input
								id="hook-attempts"
								type="number"
								min={1}
								max={10}
								value={maxAttempts}
								onChange={(e) => setMaxAttempts(Number(e.target.value))}
							/>
						</div>

						{error && <p role="alert" className="text-sm text-red-600">{error}</p>}

						<div className="flex justify-end gap-2">
							<Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
								{t("common.cancel")}
							</Button>
							<Button type="submit" disabled={create.isPending || events.length === 0}>
								<RefreshCw
									className={create.isPending ? "h-4 w-4 animate-spin" : "hidden"}
								/>
								{t("webhooks.create")}
							</Button>
						</div>
					</form>
				</DialogContent>
			</Dialog>
			<StepUpDialog
				open={confirming}
				hasPassword={securityStatus?.passwordSet ?? true}
				hasPasskey={(securityStatus?.passkeys.length ?? 0) > 0}
				requireSecondFactor={securityStatus?.requireSecondFactor ?? false}
				totpEnabled={securityStatus?.totpEnabled ?? false}
				action="webhook.change"
				onOpenChange={setConfirming}
				onAuthorized={(token) => create.mutate(token)}
			/>
			<StepUpDialog
				open={!!enabling}
				hasPassword={securityStatus?.passwordSet ?? true}
				hasPasskey={(securityStatus?.passkeys.length ?? 0) > 0}
				requireSecondFactor={securityStatus?.requireSecondFactor ?? false}
				totpEnabled={securityStatus?.totpEnabled ?? false}
				action="webhook.change"
				onOpenChange={(open) => { if (!open) setEnabling(null); }}
				onAuthorized={(token) => { if (enabling) toggle.mutate({ hook: enabling, stepUpToken: token }); }}
			/>
		</div>
	);
}
