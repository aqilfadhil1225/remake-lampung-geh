import type { components } from "./schema";
import { apiFetch } from "./client";

export type HomePayload = components["schemas"]["HomePayload"];
export type NavigationPayload = components["schemas"]["NavigationPayload"];
export type SidebarPayload = components["schemas"]["SidebarPayload"];

interface ApiEnvelope<T> {
  data: T;
}

export async function getHomePayload(): Promise<HomePayload> {
  const res = await apiFetch<ApiEnvelope<HomePayload>>("/home");
  return res.data;
}

export async function getNavigationPayload(): Promise<NavigationPayload> {
  const res = await apiFetch<ApiEnvelope<NavigationPayload>>("/navigation");
  return res.data;
}

export async function getSidebarPayload(): Promise<SidebarPayload> {
  const res = await apiFetch<ApiEnvelope<SidebarPayload>>("/sidebar");
  return res.data;
}
