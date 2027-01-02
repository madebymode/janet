package main

import (
	"fmt"
	"testing"
	"time"

	"github.com/aybabtme/log"
	"github.com/slack-go/slack"
	"github.com/troyxmccall/janet/database"
)

func TestQueueTransaction(t *testing.T) {
	service := BackfillService{logger: log.KV("service", "test")}
	stats := &BackfillStats{}
	record := &database.BackfillRecord{FromUser: "former.member", ToUser: "recipient"}
	if err := service.queueTransaction(record, BackfillParams{DryRun: true}, stats); err != nil || len(stats.pending) != 0 {
		t.Fatalf("dry run queued a write or failed: %v", err)
	}
	invalid := &database.BackfillRecord{FromUser: "sender", ToUser: "<!channel>"}
	if err := service.queueTransaction(invalid, BackfillParams{}, stats); err != database.ErrInvalidUsername {
		t.Fatalf("expected invalid username, got %v", err)
	}
	if err := service.queueTransaction(record, BackfillParams{}, stats); err != nil || len(stats.pending) != 1 || stats.pending[0] != record {
		t.Fatalf("expected only the valid record to be queued: %v", err)
	}
}

func TestPlainTextKarma(t *testing.T) {
	service := BackfillService{}
	for text, want := range map[string]int{"former.member++++": 3, "former.member++++++++": 5, "former.member++": 1} {
		got := service.parseKarmaFromTextWithFallback(text, "sender", 5, nil)
		if len(got) != 1 || got[0].ToUser != "former.member" || got[0].Points != want {
			t.Errorf("unexpected karma for %q: %+v", text, got)
		}
	}
	if got := service.parseKarmaFromTextWithFallback("+++++", "sender", 5, nil); len(got) != 0 {
		t.Error("standalone plus signs should not create a recipient")
	}
}

func TestRateLimitWait(t *testing.T) {
	err := fmt.Errorf("history: %w", &slack.RateLimitedError{RetryAfter: 90 * time.Second})
	if wait := rateLimitWait(err, 1); wait < 90*time.Second {
		t.Fatalf("retry before Slack cooldown: %v", wait)
	}
	if rateLimitWait(fmt.Errorf("HTTP 429"), 1) < time.Minute {
		t.Fatal("missing cooldown for generic 429")
	}
	if rateLimitWait(fmt.Errorf("not_in_channel"), 1) != 0 {
		t.Fatal("unexpected retry on permission error")
	}
}
