package handlers

import (
	"regexp"

	"github.com/troyxmccall/janet/database"
)

// isValidUsername validates username input to prevent injection attacks
func isValidUsername(username string) bool {
	if username == "" || len(username) > 50 {
		return false
	}
	// Allow alphanumeric characters, underscores, hyphens, and dots
	validUsernameRegex := regexp.MustCompile(`^[a-zA-Z0-9._-]+$`)
	return validUsernameRegex.MatchString(username)
}

// Keep former members in historical standings. Preserve SQL ties while
// closing rank gaps left by hidden bots.
func filterBots(users []*database.UserSummary) []*database.UserSummary {
	filtered := make([]*database.UserSummary, 0, len(users))
	var previousRank, rank int
	for _, user := range users {
		if user.IsBot {
			continue
		}
		if len(filtered) == 0 || user.Rank != previousRank {
			rank = len(filtered) + 1
		}
		previousRank = user.Rank
		user.Rank = rank
		filtered = append(filtered, user)
	}
	return filtered
}
