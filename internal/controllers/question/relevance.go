package question

import (
	"net/http"
	"strings"
	"unicode"
	"unicode/utf8"
	dbModels "word-flashcard/data/models"
	"word-flashcard/internal/controllers/common"
	"word-flashcard/internal/models"

	"github.com/Masterminds/squirrel"
	"github.com/gin-gonic/gin"
)

// Match tiers, ordered from the best match to the weakest one.
const (
	// tierWholeWord: the question text contains the keyword as a whole word.
	tierWholeWord = iota
	// tierQuestionText: the question text contains the keyword inside a longer word.
	tierQuestionText
	// tierOptions: the keyword was only found in an answer option.
	tierOptions
	// tierOther: the keyword was only found in the notes or the reference.
	tierOther
)

// containsWholeWord reports whether text contains term, ignoring letter case,
// without the match being part of a longer word. A side of the term that does
// not start (or end) with an ASCII letter or digit, e.g. CJK text, has no word
// boundary to respect, and CJK characters next to an ASCII term do not count
// as part of its word.
func containsWholeWord(text, term string) bool {
	lowerText, lowerTerm := strings.ToLower(text), strings.ToLower(term)
	if lowerTerm == "" {
		return false
	}

	first, _ := utf8.DecodeRuneInString(lowerTerm)
	last, _ := utf8.DecodeLastRuneInString(lowerTerm)

	for from := 0; from < len(lowerText); {
		index := strings.Index(lowerText[from:], lowerTerm)
		if index == -1 {
			return false
		}
		start := from + index
		end := start + len(lowerTerm)

		before, _ := utf8.DecodeLastRuneInString(lowerText[:start])
		after, _ := utf8.DecodeRuneInString(lowerText[end:])
		startsClean := !isASCIIWordRune(first) || start == 0 || !isWordRune(before)
		endsClean := !isASCIIWordRune(last) || end == len(lowerText) || !isWordRune(after)
		if startsClean && endsClean {
			return true
		}

		_, size := utf8.DecodeRuneInString(lowerText[start:])
		from = start + size
	}

	return false
}

func isASCIIWordRune(r rune) bool {
	return r < utf8.RuneSelf && (unicode.IsLetter(r) || unicode.IsDigit(r))
}

// isWordRune reports whether r continues a word. CJK characters are not
// separated by spaces, so they count as boundaries for a neighbouring ASCII term.
func isWordRune(r rune) bool {
	if unicode.In(r, unicode.Han, unicode.Hiragana, unicode.Katakana, unicode.Hangul) {
		return false
	}
	return unicode.IsLetter(r) || unicode.IsDigit(r)
}

// containsFold reports whether text contains term, ignoring letter case.
func containsFold(text *string, term string) bool {
	return text != nil && strings.Contains(strings.ToLower(*text), strings.ToLower(term))
}

// questionMatchTier determines the tier of a single question for the keywords.
func questionMatchTier(q *dbModels.Question, terms []string) int {
	if q.Question != nil {
		for _, term := range terms {
			if containsWholeWord(*q.Question, term) {
				return tierWholeWord
			}
		}
		for _, term := range terms {
			if containsFold(q.Question, term) {
				return tierQuestionText
			}
		}
	}

	for _, option := range []*string{q.OptionA, q.OptionB, q.OptionC, q.OptionD} {
		for _, term := range terms {
			if containsFold(option, term) {
				return tierOptions
			}
		}
	}

	return tierOther
}

// rankQuestionsByRelevance stably regroups questions by match tier, so the
// relative order inside each tier (the order requested by the caller) is preserved.
func rankQuestionsByRelevance(questions []*dbModels.Question, terms []string) []*dbModels.Question {
	tiers := make([][]*dbModels.Question, tierOther+1)
	for _, q := range questions {
		tier := questionMatchTier(q, terms)
		tiers[tier] = append(tiers[tier], q)
	}

	ranked := make([]*dbModels.Question, 0, len(questions))
	for _, group := range tiers {
		ranked = append(ranked, group...)
	}
	return ranked
}

// respondRankedQuestionList writes the page of questions matching where, grouped
// by how well they match terms. It loads every match in the requested sort order,
// groups them by tier and only then paginates, so ranking stays consistent
// across pages. Invalid parameters and database failures are written as error
// responses.
func (qc *Controller) respondRankedQuestionList(c *gin.Context, where squirrel.Sqlizer, terms []string) {
	query, ok := parseListQuery(c)
	if !ok {
		return
	}

	questions, err := qc.questionPeer.Select([]*string{}, where, query.orderBy, nil, nil)
	if err != nil {
		common.ResponseError(http.StatusInternalServerError, "Failed to fetch data from database", models.ErrCodeInternalError, err, c)
		return
	}

	page := common.PaginateSlice(rankQuestionsByRelevance(questions, terms), &query.limit, &query.offset)
	common.ResponseSuccess(http.StatusOK, qc.convertToEntities(page), c)
}
