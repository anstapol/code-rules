export type Violation = { message: string; path: string; rule: string };

// One directory holding one directory per feature, repo-relative, no trailing slash.
export type FeatureRoot = {
  dir: string;
  // Features that carry the app rather than a domain; exempt from the taxonomy.
  infraFeatures?: readonly string[];
  roleDirs?: readonly string[];
  roleFiles: readonly string[];
};

export type RouteRoot = { dir: string; files: readonly string[] };

export type CheckOptions = {
  // Relative to where the test runs, the workspace root.
  dir: string;
  extraRoleDirs?: readonly string[];
  extraRoleFiles?: readonly string[];
  infraFeatures?: readonly string[];
  // Feature directories that are features directories themselves, checked by their own call.
  nested?: readonly string[];
  // The Biome entry point the workspace extends; it decides the write role.
  profile: Profile;
};

export type Profile = 'expo-app' | 'next-monorepo' | 'next-site' | 'tanstack' | 'typescript';
export type Roles = { dirs: readonly string[]; files: readonly string[] };

export type RouteOptions = { dir: string; extraFiles?: readonly string[] };

export declare const BASE_ROLES: Roles;
export declare const PROFILE_ROLES: Record<Profile, Roles>;
export declare function rolesFor(profile: Profile): Roles;
export declare const ROUTE_FILES: readonly string[];

export declare function checkRoot(paths: readonly string[], root: FeatureRoot): Violation[];
export declare function checkAll(paths: readonly string[], roots: readonly FeatureRoot[]): Violation[];
export declare function checkRoutes(paths: readonly string[], root: RouteRoot): Violation[];
export declare function checkFeatures(options: CheckOptions): Violation[];
export declare function checkAppRoutes(options: RouteOptions): Violation[];
export declare function formatViolations(violations: readonly Violation[]): string;
