package common

import (
	"fmt"
	"strings"
	"word-flashcard/internal/models"
)

// RankRelevance is the value of the `rank` query parameter that groups search
// results by how well they match the keyword before applying the requested sort.
const RankRelevance = "relevance"

// ValidateRankParam checks the `rank` query parameter; an empty value means no ranking.
func ValidateRankParam(rank string) error {
	if rank != "" && rank != RankRelevance {
		return fmt.Errorf("unsupported rank %q. Supported values: %s", rank, RankRelevance)
	}
	return nil
}

// ExtractLikeTerms collects the literal keywords that the conditions on column
// key of a filter search for, so that stronger hits can be told apart from
// partial ones. Patterns with wildcards in the middle cannot be reduced to a
// literal and are skipped.
func ExtractLikeTerms(filter *models.SearchFilter, key string) []string {
	if filter == nil {
		return nil
	}

	var terms []string
	for _, condition := range filter.Conditions {
		if condition.Key != key {
			continue
		}

		switch condition.Operator {
		case "equal", "eq":
			if condition.Value != "" {
				terms = append(terms, condition.Value)
			}
		case "like":
			// Surrounding wildcards only widen the match, the keyword itself stays literal.
			pattern := strings.TrimSuffix(strings.TrimPrefix(condition.Value, "%"), "%")
			if term, ok := UnescapeLikePattern(pattern); ok && term != "" {
				terms = append(terms, term)
			}
		}
	}

	return terms
}

// UnescapeLikePattern converts a LIKE pattern into the literal text it matches.
// It reports false when the pattern contains an unescaped wildcard.
func UnescapeLikePattern(pattern string) (string, bool) {
	var literal strings.Builder
	runes := []rune(pattern)
	for i := 0; i < len(runes); i++ {
		switch {
		case runes[i] == '\\' && i+1 < len(runes):
			i++
			literal.WriteRune(runes[i])
		case runes[i] == '%' || runes[i] == '_':
			return "", false
		default:
			literal.WriteRune(runes[i])
		}
	}
	return literal.String(), true
}

// PaginateSlice applies limit/offset to an in-memory list; nil means unbounded.
func PaginateSlice[T any](items []T, limit *uint64, offset *uint64) []T {
	start := 0
	if offset != nil {
		start = int(min(*offset, uint64(len(items))))
	}
	end := len(items)
	if limit != nil {
		end = int(min(uint64(start)+*limit, uint64(len(items))))
	}
	return items[start:end]
}
