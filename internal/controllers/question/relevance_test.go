package question

import (
	"testing"
	dbModels "word-flashcard/data/models"

	"github.com/stretchr/testify/assert"
)

func newRelevanceTestQuestion(id int, question, optionA, notes string) *dbModels.Question {
	empty := ""
	return &dbModels.Question{
		Id:        &id,
		Question:  &question,
		OptionA:   &optionA,
		OptionB:   &empty,
		OptionC:   &empty,
		OptionD:   &empty,
		Reference: &empty,
		Notes:     &notes,
	}
}

func relevanceTestQuestionIDs(questions []*dbModels.Question) []int {
	ids := make([]int, 0, len(questions))
	for _, q := range questions {
		ids = append(ids, *q.Id)
	}
	return ids
}

// TestContainsWholeWord tests the containsWholeWord function
func TestContainsWholeWord(t *testing.T) {
	tests := []struct {
		name string
		text string
		term string
		want bool
	}{
		{name: "whole word", text: "Do it for her or him", term: "or", want: true},
		{name: "ignores letter case", text: "OR else", term: "or", want: true},
		{name: "inside a longer word", text: "Do it for him", term: "or", want: false},
		{name: "prefix of a longer word", text: "orchard", term: "or", want: false},
		{name: "suffix of a longer word", text: "for", term: "or", want: false},
		{name: "next to punctuation", text: "either (or) neither", term: "or", want: true},
		{name: "at the start and end", text: "or", term: "or", want: true},
		{name: "second occurrence is whole", text: "for or", term: "or", want: true},
		{name: "adjacent digits are part of the word", text: "or2", term: "or", want: false},
		{name: "empty term", text: "anything", term: "", want: false},
		{name: "empty text", text: "", term: "or", want: false},
		{name: "cjk term needs no boundary", text: "他吃了蘋果派", term: "蘋果", want: true},
		{name: "cjk characters are boundaries of an ascii term", text: "這個for很重要", term: "for", want: true},
		{name: "accented letters belong to the word", text: "café", term: "caf", want: false},
		{name: "phrase on word edges", text: "in spite of the rain", term: "spite of", want: true},
		{name: "phrase starting inside a word", text: "in spite of the rain", term: "pite of", want: false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			assert.Equal(t, tt.want, containsWholeWord(tt.text, tt.term))
		})
	}
}

// TestQuestionMatchTier tests the questionMatchTier function
func TestQuestionMatchTier(t *testing.T) {
	nilText := &dbModels.Question{}

	tests := []struct {
		name     string
		question *dbModels.Question
		terms    []string
		want     int
	}{
		{
			name:     "whole word in the question",
			question: newRelevanceTestQuestion(1, "Choose either A or B", "x", ""),
			terms:    []string{"or"},
			want:     tierWholeWord,
		},
		{
			name:     "inside a longer word of the question",
			question: newRelevanceTestQuestion(1, "Look for it", "x", ""),
			terms:    []string{"or"},
			want:     tierQuestionText,
		},
		{
			name:     "only in an option",
			question: newRelevanceTestQuestion(1, "Pick one", "nor", ""),
			terms:    []string{"or"},
			want:     tierOptions,
		},
		{
			name:     "only in the notes",
			question: newRelevanceTestQuestion(1, "Pick one", "x", "either A or B"),
			terms:    []string{"or"},
			want:     tierOther,
		},
		{
			name:     "question text wins over an option",
			question: newRelevanceTestQuestion(1, "A or B", "nor", ""),
			terms:    []string{"or"},
			want:     tierWholeWord,
		},
		{
			name:     "no terms",
			question: newRelevanceTestQuestion(1, "A or B", "nor", ""),
			terms:    nil,
			want:     tierOther,
		},
		{
			name:     "missing fields never match",
			question: nilText,
			terms:    []string{"or"},
			want:     tierOther,
		},
		{
			name:     "any of several terms",
			question: newRelevanceTestQuestion(1, "Pick one", "x", ""),
			terms:    []string{"nothing", "pick"},
			want:     tierWholeWord,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			assert.Equal(t, tt.want, questionMatchTier(tt.question, tt.terms))
		})
	}
}

// TestRankQuestionsByRelevance tests the rankQuestionsByRelevance function
func TestRankQuestionsByRelevance(t *testing.T) {
	tests := []struct {
		name      string
		questions []*dbModels.Question
		terms     []string
		wantIDs   []int
	}{
		{
			name: "groups by tier and keeps the requested order inside each tier",
			questions: []*dbModels.Question{
				newRelevanceTestQuestion(1, "Pick one", "x", "or in notes"),
				newRelevanceTestQuestion(2, "Pick one", "nor", ""),
				newRelevanceTestQuestion(3, "Look for it", "x", ""),
				newRelevanceTestQuestion(4, "A or B", "x", ""),
				newRelevanceTestQuestion(5, "Pick one", "or", ""),
				newRelevanceTestQuestion(6, "C or D", "x", ""),
			},
			terms:   []string{"or"},
			wantIDs: []int{4, 6, 3, 2, 5, 1},
		},
		{
			name: "without terms the order is unchanged",
			questions: []*dbModels.Question{
				newRelevanceTestQuestion(2, "b", "x", ""),
				newRelevanceTestQuestion(1, "a", "x", ""),
			},
			terms:   nil,
			wantIDs: []int{2, 1},
		},
		{
			name:      "empty input",
			questions: nil,
			terms:     []string{"or"},
			wantIDs:   []int{},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := rankQuestionsByRelevance(tt.questions, tt.terms)
			assert.Equal(t, tt.wantIDs, relevanceTestQuestionIDs(got))
		})
	}
}
