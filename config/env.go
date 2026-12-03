package config

import "os"

// Env reads an operator-facing environment variable by its suffix (the name
// without a brand prefix, e.g. "PG_HOST"). It returns SANTA_<name> when set and
// non-empty, otherwise ARTEX_<name>, otherwise "". The fallback lets a stale
// .env written against the old ARTEX_ prefix keep working after the Saint Nick
// rename, so a rename never silently misconfigures a running deployment.
func Env(name string) string {
	if v := os.Getenv("SANTA_" + name); v != "" {
		return v
	}
	return os.Getenv("ARTEX_" + name)
}
