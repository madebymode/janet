package handlers

import (
	"net/http"
	"time"

	"github.com/gorilla/mux"
	"github.com/troyxmccall/janet/database"
)

// HandleAPILeaderboard handles requests for the general leaderboard
func (h *Handler) HandleAPILeaderboard(w http.ResponseWriter, r *http.Request) {
	limit := parseIntQuery(r, "limit", 10, 1, 100)

	var leaderboard []*database.UserSummary
	var err error

	// Check for year query parameter
	yearInt, err := parseOptionalYear(r)
	if err != nil {
		http.Error(w, "Invalid year", http.StatusBadRequest)
		return
	}
	if yearInt > 0 {
		// Year specified, get year-specific leaderboard
		leaderboard, err = h.db.GetYearlyLeaderboard(yearInt, limit)
		if err != nil {
			h.logger.Err(err).Error("failed to get yearly leaderboard")
			http.Error(w, "Internal Server Error", http.StatusInternalServerError)
			return
		}
	} else {
		// No year specified, get all-time leaderboard
		leaderboard, err = h.db.GetCurrentLeaderboard(limit)
		if err != nil {
			h.logger.Err(err).Error("failed to get leaderboard")
			http.Error(w, "Internal Server Error", http.StatusInternalServerError)
			return
		}
	}

	// Enrich user data with Slack information
	enrichedLeaderboard := h.slack.EnrichUsersWithSlackInfo(leaderboard)

	// Filter out bots by default (unless show_all=true)
	if !parseBoolQuery(r, "show_all") {
		enrichedLeaderboard = filterBots(enrichedLeaderboard)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"users": enrichedLeaderboard})
}

// HandleAPIYearlyLeaderboard handles requests for yearly leaderboards
func (h *Handler) HandleAPIYearlyLeaderboard(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	year := vars["year"]

	yearInt, err := parseRequiredYear(year)
	if err != nil {
		http.Error(w, "Invalid year", http.StatusBadRequest)
		return
	}

	month, err := parseOptionalMonth(r)
	if err != nil {
		http.Error(w, "Invalid month", http.StatusBadRequest)
		return
	}

	limit := parseIntQuery(r, "limit", 25, 1, 100)

	var leaderboard []*database.UserSummary
	if month > 0 {
		leaderboard, err = h.db.GetLeaderboardByYearMonth(yearInt, month, limit)
	} else {
		leaderboard, err = h.db.GetYearlyLeaderboard(yearInt, limit)
	}
	if err != nil {
		h.logger.Err(err).Error("failed to get yearly leaderboard")
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}

	// Enrich user data with Slack information
	enrichedLeaderboard := h.slack.EnrichUsersWithSlackInfo(leaderboard)

	// Filter out bots by default (unless show_all=true)
	if !parseBoolQuery(r, "show_all") {
		enrichedLeaderboard = filterBots(enrichedLeaderboard)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"users": enrichedLeaderboard})
}

// HandleAPICurrentLeaderboard handles requests for current year vs all-time leaderboards
func (h *Handler) HandleAPICurrentLeaderboard(w http.ResponseWriter, r *http.Request) {
	limit := parseIntQuery(r, "limit", 25, 1, 100)

	currentYear := time.Now().Year()

	// Get current year leaderboard
	currentLeaderboard, err := h.db.GetYearlyLeaderboard(currentYear, limit)
	if err != nil {
		h.logger.Err(err).Error("failed to get current year leaderboard")
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}

	// Get all-time leaderboard
	allTimeLeaderboard, err := h.db.GetCurrentLeaderboard(limit)
	if err != nil {
		h.logger.Err(err).Error("failed to get all-time leaderboard")
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}

	// Enrich both leaderboards with Slack information
	enrichedCurrentLeaderboard := h.slack.EnrichUsersWithSlackInfo(currentLeaderboard)
	enrichedAllTimeLeaderboard := h.slack.EnrichUsersWithSlackInfo(allTimeLeaderboard)

	// Filter out bots by default (unless show_all=true)
	if !parseBoolQuery(r, "show_all") {
		enrichedCurrentLeaderboard = filterBots(enrichedCurrentLeaderboard)
		enrichedAllTimeLeaderboard = filterBots(enrichedAllTimeLeaderboard)
	}

	response := map[string]interface{}{
		"current": enrichedCurrentLeaderboard,
		"allTime": enrichedAllTimeLeaderboard,
		"year":    currentYear,
	}

	writeJSON(w, http.StatusOK, response)
}
