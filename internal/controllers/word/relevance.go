package word

import (
	"strings"
	dbModels "word-flashcard/data/models"
	"word-flashcard/data/schema"
	"word-flashcard/internal/controllers/common"
	"word-flashcard/internal/models"

	"github.com/Masterminds/squirrel"
)

// Match tiers, ordered from the best match to the weakest one.
const (
	// tierExact: the `word` field equals the keyword.
	tierExact = iota
	// tierWordField: the `word` field matches the filter but is not an exact hit.
	tierWordField
	// tierOther: the word was only found through its definitions or notes.
	tierOther
)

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

	page := common.PaginateSlice(rankWordsByRelevance(words, wordFieldIDs, exactTerms), limit, offset)

	wordsDefs, err := wc.fetchWordDefinitionsForWords(page)
	if err != nil {
		return nil, err
	}

	return wc.transformToWordEntities(page, wordsDefs), nil
}
