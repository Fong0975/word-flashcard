package common

import (
	"testing"
	"word-flashcard/internal/models"

	"github.com/stretchr/testify/assert"
)

// TestValidateRankParam tests the ValidateRankParam function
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
			err := ValidateRankParam(tt.rank)
			if tt.wantErr {
				assert.Error(t, err)
			} else {
				assert.NoError(t, err)
			}
		})
	}
}

// TestExtractLikeTerms tests the ExtractLikeTerms function
func TestExtractLikeTerms(t *testing.T) {
	tests := []struct {
		name   string
		filter *models.SearchFilter
		key    string
		want   []string
	}{
		{name: "nil filter", filter: nil, key: "word", want: nil},
		{
			name: "like with surrounding wildcards",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: "word", Operator: "like", Value: "%pleasant%"},
			}},
			key:  "word",
			want: []string{"pleasant"},
		},
		{
			name: "equal operator keeps the value",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: "word", Operator: "eq", Value: "pleasant"},
			}},
			key:  "word",
			want: []string{"pleasant"},
		},
		{
			name: "escaped wildcards are literal",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: "word", Operator: "like", Value: `%100\%\_ok%`},
			}},
			key:  "word",
			want: []string{"100%_ok"},
		},
		{
			name: "unescaped inner wildcard is skipped",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: "word", Operator: "like", Value: "%ple_sant%"},
			}},
			key:  "word",
			want: nil,
		},
		{
			name: "only wildcards yields nothing",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: "word", Operator: "like", Value: "%%"},
			}},
			key:  "word",
			want: nil,
		},
		{
			name: "other columns and operators are ignored",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: "familiarity", Operator: "in", Value: `["red"]`},
				{Key: "word", Operator: "ne", Value: "pleasant"},
			}},
			key:  "word",
			want: nil,
		},
		{
			name: "only the requested column is read",
			filter: &models.SearchFilter{Conditions: []models.SearchCondition{
				{Key: "question", Operator: "like", Value: "%stay%"},
				{Key: "notes", Operator: "like", Value: "%stay%"},
			}},
			key:  "question",
			want: []string{"stay"},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			assert.Equal(t, tt.want, ExtractLikeTerms(tt.filter, tt.key))
		})
	}
}

// TestUnescapeLikePattern tests the UnescapeLikePattern function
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
			got, ok := UnescapeLikePattern(tt.pattern)
			assert.Equal(t, tt.wantLiteral, ok)
			assert.Equal(t, tt.want, got)
		})
	}
}

// TestPaginateSlice tests the PaginateSlice function
func TestPaginateSlice(t *testing.T) {
	u := func(v uint64) *uint64 { return &v }
	items := []int{1, 2, 3, 4, 5}

	tests := []struct {
		name   string
		limit  *uint64
		offset *uint64
		want   []int
	}{
		{name: "no limit and no offset", limit: nil, offset: nil, want: []int{1, 2, 3, 4, 5}},
		{name: "first page", limit: u(2), offset: u(0), want: []int{1, 2}},
		{name: "middle page", limit: u(2), offset: u(2), want: []int{3, 4}},
		{name: "last partial page", limit: u(2), offset: u(4), want: []int{5}},
		{name: "offset beyond the end", limit: u(2), offset: u(10), want: []int{}},
		{name: "limit larger than the list", limit: u(100), offset: u(1), want: []int{2, 3, 4, 5}},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			assert.Equal(t, tt.want, PaginateSlice(items, tt.limit, tt.offset))
		})
	}
}
