package handlers

import (
	"testing"

	"github.com/troyxmccall/janet/database"
)

func TestFilterBotsKeepsFormerMembersAndTies(t *testing.T) {
	users := []*database.UserSummary{
		{Rank: 1, IsBot: true},
		{Rank: 2, IsDeleted: true, TotalPoints: 19},
		{Rank: 2, TotalPoints: 19},
		{Rank: 4, TotalPoints: 10},
	}
	got := filterBots(users)
	if len(got) != 3 || !got[0].IsDeleted {
		t.Fatalf("expected all three human users, got %+v", got)
	}
	for i, want := range []int{1, 1, 3} {
		if got[i].Rank != want {
			t.Errorf("row %d rank = %d, want %d", i, got[i].Rank, want)
		}
	}
}
