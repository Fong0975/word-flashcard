package word

import (
	"testing"
	dbModels "word-flashcard/data/models"
	"word-flashcard/data/schema"
	"word-flashcard/internal/models"

	"github.com/Masterminds/squirrel"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
)

func newRelevanceTestWord(id int, word string) *dbModels.Word {
	return &dbModels.Word{Id: &id, Word: &word}
}

func relevanceTestWordIDs(words []*dbModels.Word) []int {
	ids := make([]int, 0, len(words))
	for _, w := range words {
		ids = append(ids, *w.Id)
	}
	return ids
}

// TestValidateRankParam tests the validateRankParam function
func TestValidateRankParam(t *testing.T) {
	tests := []struct {
		name    string
		rank    string
		wantErr bool
	}{
		{name: "empty means no ranking", rank: "", wantErr: false},
		{name: "relevance is supported", rank: "relevance", wantErr: false},
		{name: "unknown value is rejected", rank: "popularity", wantErr: true},
		{name: "value is case sensitive", rank: "Relevance", wantErr: true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			err := validateRankParam(tt.rank)
			if tt.wantErr {
				assert.Error(t, err)
			} else {
				assert.NoError(t, err)
			}
		})
	}
}

// TestExtractExactTerms tests the extractExactTerms function
func TestExtractExactTerms(t *testing.T) {
	tests := []struct {
		name   string
		filter *models.SearchFilter
		want   []string
	}{
		{name: "nil filter", filter: nil, want: nil},
		{
			name: "like with surrounding wildcards",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: schema.WORD_WORD, Operator: "like", Value: "%pleasant%"},
			}},
			want: []string{"pleasant"},
		},
		{
			name: "equal operator keeps the value",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: schema.WORD_WORD, Operator: "eq", Value: "pleasant"},
			}},
			want: []string{"pleasant"},
		},
		{
			name: "escaped wildcards are literal",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: schema.WORD_WORD, Operator: "like", Value: `%100\%\_ok%`},
			}},
			want: []string{"100%_ok"},
		},
		{
			name: "unescaped inner wildcard is skipped",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: schema.WORD_WORD, Operator: "like", Value: "%ple_sant%"},
			}},
			want: nil,
		},
		{
			name: "only wildcards yields nothing",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: schema.WORD_WORD, Operator: "like", Value: "%%"},
			}},
			want: nil,
		},
		{
			name: "other columns and operators are ignored",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: schema.WORD_FAMILIARITY, Operator: "in", Value: `["red"]`},
				{Key: schema.WORD_WORD, Operator: "ne", Value: "pleasant"},
			}},
			want: nil,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			assert.Equal(t, tt.want, extractExactTerms(tt.filter))
		})
	}
}

// TestUnescapeLikePattern tests the unescapeLikePattern function
func TestUnescapeLikePattern(t *testing.T) {
	tests := []struct {
		name        string
		pattern     string
		want        string
		wantLiteral bool
	}{
		{name: "plain text", pattern: "pleasant", want: "pleasant", wantLiteral: true},
		{name: "escaped percent", pattern: `a\%b`, want: "a%b", wantLiteral: true},
		{name: "escaped underscore", pattern: `a\_b`, want: "a_b", wantLiteral: true},
		{name: "escaped backslash", pattern: `a\\b`, want: `a\b`, wantLiteral: true},
		{name: "trailing lone backslash is kept", pattern: `ab\`, want: `ab\`, wantLiteral: true},
		{name: "unescaped percent", pattern: "a%b", want: "", wantLiteral: false},
		{name: "unescaped underscore", pattern: "a_b", want: "", wantLiteral: false},
		{name: "multibyte text", pattern: "愉快pleasant", want: "愉快pleasant", wantLiteral: true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, ok := unescapeLikePattern(tt.pattern)
			assert.Equal(t, tt.wantLiteral, ok)
			assert.Equal(t, tt.want, got)
		})
	}
}

// TestRankWordsByRelevance tests the rankWordsByRelevance function
func TestRankWordsByRelevance(t *testing.T) {
	tests := []struct {
		name         string
		words        []*dbModels.Word
		wordFieldIDs []int
		exactTerms   []string
		wantIDs      []int
	}{
		{
			name: "exact, then word field, then definition-only; sort kept inside each tier",
			words: []*dbModels.Word{
				newRelevanceTestWord(1, "abide"),
				newRelevanceTestWord(2, "displeasant"),
				newRelevanceTestWord(3, "bliss"),
				newRelevanceTestWord(4, "pleasant"),
				newRelevanceTestWord(5, "unpleasant"),
			},
			wordFieldIDs: []int{2, 4, 5},
			exactTerms:   []string{"pleasant"},
			wantIDs:      []int{4, 2, 5, 1, 3},
		},
		{
			name: "exact match ignores case",
			words: []*dbModels.Word{
				newRelevanceTestWord(1, "unpleasant"),
				newRelevanceTestWord(2, "Pleasant"),
			},
			wordFieldIDs: []int{1, 2},
			exactTerms:   []string{"PLEASANT"},
			wantIDs:      []int{2, 1},
		},
		{
			name: "no exact terms keeps the requested order within tiers",
			words: []*dbModels.Word{
				newRelevanceTestWord(1, "a"),
				newRelevanceTestWord(2, "b"),
				newRelevanceTestWord(3, "c"),
			},
			wordFieldIDs: []int{1, 2, 3},
			exactTerms:   nil,
			wantIDs:      []int{1, 2, 3},
		},
		{
			name: "word without text can never be an exact hit",
			words: []*dbModels.Word{
				{Id: new(int)},
				newRelevanceTestWord(7, "pleasant"),
			},
			wordFieldIDs: nil,
			exactTerms:   []string{"pleasant"},
			wantIDs:      []int{7, 0},
		},
		{
			name:         "empty input",
			words:        nil,
			wordFieldIDs: []int{1},
			exactTerms:   []string{"x"},
			wantIDs:      []int{},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := rankWordsByRelevance(tt.words, tt.wordFieldIDs, tt.exactTerms)
			assert.Equal(t, tt.wantIDs, relevanceTestWordIDs(got))
		})
	}
}

// TestPaginateWords tests the paginateWords function
func TestPaginateWords(t *testing.T) {
	u := func(v uint64) *uint64 { return &v }
	words := []*dbModels.Word{
		newRelevanceTestWord(1, "a"),
		newRelevanceTestWord(2, "b"),
		newRelevanceTestWord(3, "c"),
		newRelevanceTestWord(4, "d"),
		newRelevanceTestWord(5, "e"),
	}

	tests := []struct {
		name    string
		limit   *uint64
		offset  *uint64
		wantIDs []int
	}{
		{name: "no limit and no offset", limit: nil, offset: nil, wantIDs: []int{1, 2, 3, 4, 5}},
		{name: "first page", limit: u(2), offset: u(0), wantIDs: []int{1, 2}},
		{name: "middle page", limit: u(2), offset: u(2), wantIDs: []int{3, 4}},
		{name: "last partial page", limit: u(2), offset: u(4), wantIDs: []int{5}},
		{name: "offset beyond the end", limit: u(2), offset: u(10), wantIDs: []int{}},
		{name: "limit larger than the list", limit: u(100), offset: u(1), wantIDs: []int{2, 3, 4, 5}},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := paginateWords(words, tt.limit, tt.offset)
			assert.Equal(t, tt.wantIDs, relevanceTestWordIDs(got))
		})
	}
}

// TestQueryRankedWordsByIDsWithPagination tests the queryRankedWordsByIDsWithPagination method
func (suite *HelperTestSuite) TestQueryRankedWordsByIDsWithPagination() {
	limit := uint64(1)
	offset := uint64(1)

	tests := []struct {
		name      string
		wordIDs   []int
		limit     *uint64
		offset    *uint64
		setupMock func()
		wantIDs   []int
		wantErr   bool
	}{
		{
			name:      "no ids returns an empty list without querying",
			wordIDs:   nil,
			setupMock: func() {},
			wantIDs:   []int{},
		},
		{
			name:    "ranks across the whole set before paginating",
			wordIDs: []int{1, 2, 3},
			limit:   &limit,
			offset:  &offset,
			setupMock: func() {
				// Requested sort order: 1 (definition-only), 2 (partial), 3 (exact).
				suite.mockWordPeer.EXPECT().
					Select([]*string{}, squirrel.Eq{schema.WORD_ID: []int{1, 2, 3}}, mock.Anything, (*uint64)(nil), (*uint64)(nil)).
					Return([]*dbModels.Word{
						newRelevanceTestWord(1, "abide"),
						newRelevanceTestWord(2, "unpleasant"),
						newRelevanceTestWord(3, "pleasant"),
					}, nil).Times(1)
				// Ranked order is 3, 2, 1, so the second page holds word 2.
				suite.mockWordDefinitionPeer.EXPECT().
					Select([]*string{}, squirrel.Eq{schema.WORD_DEFINITIONS_WORD_ID: []int{2}}, mock.Anything, (*uint64)(nil), (*uint64)(nil)).
					Return([]*dbModels.WordDefinition{}, nil).Times(1)
			},
			wantIDs: []int{2},
		},
		{
			name:    "word peer error",
			wordIDs: []int{1},
			setupMock: func() {
				suite.mockWordPeer.EXPECT().
					Select(mock.Anything, mock.Anything, mock.Anything, mock.Anything, mock.Anything).
					Return(nil, suite.createTestError()).Times(1)
			},
			wantErr: true,
		},
		{
			name:    "definition peer error",
			wordIDs: []int{1},
			setupMock: func() {
				suite.mockWordPeer.EXPECT().
					Select(mock.Anything, mock.Anything, mock.Anything, mock.Anything, mock.Anything).
					Return([]*dbModels.Word{newRelevanceTestWord(1, "pleasant")}, nil).Times(1)
				suite.mockWordDefinitionPeer.EXPECT().
					Select(mock.Anything, mock.Anything, mock.Anything, mock.Anything, mock.Anything).
					Return(nil, suite.createTestError()).Times(1)
			},
			wantErr: true,
		},
	}

	for _, tt := range tests {
		suite.Run(tt.name, func() {
			suite.SetupTest()
			tt.setupMock()

			got, err := suite.controller.queryRankedWordsByIDsWithPagination(tt.wordIDs, nil, []int{2, 3}, []string{"pleasant"}, tt.limit, tt.offset)

			if tt.wantErr {
				suite.Error(err)
				suite.Nil(got)
				return
			}
			suite.NoError(err)
			ids := make([]int, 0, len(got))
			for _, w := range got {
				ids = append(ids, *w.ID)
			}
			suite.Equal(tt.wantIDs, ids)
		})
	}
}
