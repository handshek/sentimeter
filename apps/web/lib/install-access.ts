import { getInstallCommands, type PackageManager } from "./widget-catalog";

export type InstallCommands = Record<PackageManager, string>;

export type InstallEnvironment = {
  INSTALL_COMMANDS?: string;
  [name: string]: string | undefined;
};

/** Shown in place of every install command while they are locked. */
export const LOCKED_COMMAND =
  'vq7x kRm2tp@zn8w fd3 "hzc9s://yw4ml.qpx8rnte.jo/k/fk2ow-bd7mhqa.yrxn"';

export const INSTALL_COMING_SOON =
  "Installation: coming soon. Sentimeter is not released yet.";

// Sentimeter is public but unreleased. Install commands stay off every page and
// export until INSTALL_COMMANDS=live, so the site fails closed by default.
export function installCommandsLive(
  environment: InstallEnvironment = process.env,
) {
  return environment.INSTALL_COMMANDS === "live";
}

export function installCommandsFor(
  registryName: string,
  environment: InstallEnvironment = process.env,
): InstallCommands | null {
  return installCommandsLive(environment)
    ? getInstallCommands(registryName)
    : null;
}

export function namespacedCommandFor(
  registryName: string,
  environment: InstallEnvironment = process.env,
) {
  return installCommandsLive(environment)
    ? `bunx shadcn@latest add @sentimeter/${registryName}`
    : null;
}
