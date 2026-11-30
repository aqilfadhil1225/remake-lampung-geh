import { getNavigationPayload } from "@/lib/api/endpoints";
import { adaptNavigation } from "@/lib/adapters/navigation";
import { SiteHeader } from "@/components/site-shell/site-header";
import { SiteFooter } from "@/components/site-shell/site-footer";

const EMPTY_NAVIGATION = adaptNavigation(null);

export async function SiteShell({ children }: { children: React.ReactNode }) {
  let navigation = EMPTY_NAVIGATION;
  try {
    navigation = adaptNavigation(await getNavigationPayload());
  } catch (error) {
    console.warn(
      "LampungGeh navigation fetch failed; rendering shell without menus.",
      error instanceof Error ? error.message : error,
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader navigation={navigation} />
      <div className="flex-1">{children}</div>
      <SiteFooter navigation={navigation} />
    </div>
  );
}
