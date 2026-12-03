package config

import "testing"

func TestEnvPrefersNew(t *testing.T) {
	t.Setenv("SANTA_FOO", "new")
	t.Setenv("ARTEX_FOO", "old")
	if got := Env("FOO"); got != "new" {
		t.Fatalf("Env(FOO) = %q, want %q", got, "new")
	}
}

func TestEnvFallsBackToOld(t *testing.T) {
	t.Setenv("SANTA_FOO", "")
	t.Setenv("ARTEX_FOO", "old")
	if got := Env("FOO"); got != "old" {
		t.Fatalf("Env(FOO) = %q, want %q", got, "old")
	}
}

func TestEnvUnsetIsEmpty(t *testing.T) {
	t.Setenv("SANTA_FOO", "")
	t.Setenv("ARTEX_FOO", "")
	if got := Env("FOO"); got != "" {
		t.Fatalf("Env(FOO) = %q, want empty", got)
	}
}
