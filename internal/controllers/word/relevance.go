package word

import (
	"fmt"
	"strings"
	dbModels "word-flashcard/data/models"
	"word-flashcard/data/schema"
	"word-flashcard/internal/models"

	"github.com/Masterminds/squirrel"
)

// rankRelevance is the value of the `rank` query parameter that groups search
// results by how well they match the keyword before applying the requested sort.
const rankRelevance = "relevance"

// Match tiers, ordered from the best match to the weakest one.
const (
	// tierExact: the `word` field equals the keyword.
	tierExact = iota
	// tierWordField: the `word` field matches the filter but is not an exact hit.
	tierWordField
	// tierOther: the word was only found through its definitions or notes.
	tierOther
)

// validateRankParam checks the `rank` query parameter; an empty value means no ranking.
func validateRankParam(rank string) error {
	if rank != "" && rank != rankRelevance {
		return fmt.Errorf("unsupported rank %q. Supported values: %s", rank, rankRelevance)
	}
	return nil
}

// extractExactTerms collects the literal keywords that the word-field conditions
// of a filter search for, so that exact hits can be told apart from partial ones.
// Patterns with wildcards in the middle cannot be reduced to a literal and are skipped.
func extractExactTerms(filter *models.SearchFilter) []string {
	if filter == nil {
		return nil
	}

	var terms []string
	for _, condition := range filter.Conditions {
		if condition.Key != schema.WORD_WORD {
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
			if term, ok := unescapeLikePattern(pattern); ok && term != "" {
				terms = append(terms, term)
			}
		}
	}

	return terms
}

// unescapeLikePattern converts a LIKE pattern into the literal text it matches.
// It reports false when the pattern contains an unescaped wildcard.
func unescapeLikePattern(pattern string) (string, bool) {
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

// rankWordsByRelevance stably regroups words by match tier, so the relative order
// inside each tier (the order requested by the caller) is preserved.
func rankWordsByRelevance(words []*dbModels.Word, wordFieldIDs []int, exactTerms []string) []*dbModels.Word {
	wordFieldSet := make(map[int]bool, len(wordFieldIDs))
	for _, id := range wordFieldIDs {
		wordFieldSet[id] = true
	}

	tiers := make([][]*dbModels.Word, tierOther+1)
	for _, word := range words {
		tier := matchTier(word, wordFieldSet, exactTerms)
		tiers[tier] = append(tiers[tier], word)
	}

	ranked := make([]*dbModels.Word, 0, len(words))
	for _, group := range tiers {
		ranked = append(ranked, group...)
	}
	return ranked
}

// matchTier determines the tier of a single word.
func matchTier(word *dbModels.Word, wordFieldSet map[int]bool, exactTerms []string) int {
	if word.Word != nil {
		for _, term := range exactTerms {
			if strings.EqualFold(*word.Word, term) {
				return tierExact
			}
		}
	}
	if word.Id != nil && wordFieldSet[*word.Id] {
		return tierWordField
	}
	return tierOther
}

// paginateWords applies limit/offset to an in-memory list; nil means unbounded.
func paginateWords(words []*dbModels.Word, limit *uint64, offset *uint64) []*dbModels.Word {
	start := 0
	if offset != nil {
		start = int(min(*offset, uint64(len(words))))
	}
	end := len(words)
	if limit != nil {
		end = int(min(uint64(start)+*limit, uint64(len(words))))
	}
	return words[start:end]
}

// queryRankedWordsByIDsWithPagination loads every word of wordIDs in the requested
// sort order, groups them by match tier and only then paginates, so ranking stays
// consistent across pages.
func (wc *Controller) queryRankedWordsByIDsWithPagination(wordIDs []int, orderBy []*string, wordFieldIDs []int, exactTerms []string, limit *uint64, offset *uint64) ([]*models.Word, error) {
	if len(wordIDs) == 0 {
		return []*models.Word{}, nil
	}

	words, err := wc.wordPeer.Select([]*string{}, squirrel.Eq{schema.WORD_ID: wordIDs}, orderBy, nil, nil)
	if err != nil {
		return nil, err
	}

	page := paginateWords(rankWordsByRelevance(words, wordFieldIDs, exactTerms), limit, offset)

	wordsDefs, err := wc.fetchWordDefinitionsForWords(page)
	if err != nil {
		return nil, err
	}

	return wc.transformToWordEntities(page, wordsDefs), nil
}
