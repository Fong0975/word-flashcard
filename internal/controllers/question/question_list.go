package question

import (
	"fmt"
	"net/http"
	"word-flashcard/data/schema"
	"word-flashcard/internal/controllers/common"
	"word-flashcard/internal/models"

	"github.com/Masterminds/squirrel"
	"github.com/gin-gonic/gin"
)

// ListQuestions @Summary List all questions with pagination
// @Description Get all questions, supports pagination and multi-column sorting through query parameters
// @Tags questions
// @Accept json
// @Produce json
// @Param limit query int false "Maximum number of records to return (default: 100, max: 1000)"
// @Param offset query int false "Number of records to skip (default: 0)"
// @Param sort query string false "Sort columns/expressions, comma-separated. Format: col,-col,(expr),-(expr). Allowed: id,question,answer,count_practise,count_failure_practise,created_at,updated_at"
// @Success 200 {array} models.Question "List of Questions retrieved successfully"
// @Failure 400 {object} models.ErrorResponse "Bad request - Invalid query parameters"
// @Failure 500 {object} models.ErrorResponse "Internal server error - Failed to fetch data from database"
// @Router /api/questions [get]
func (qc *Controller) ListQuestions(c *gin.Context) {
	qc.respondQuestionList(c, nil)
}

// listQuery holds the pagination and ordering of a question list request.
type listQuery struct {
	limit   uint64
	offset  uint64
	orderBy []*string
}

// parseListQuery reads the limit, offset and sort query parameters, falling back
// to the newest-first default order. On invalid input it writes a 400 response
// and returns false.
func parseListQuery(c *gin.Context) (listQuery, bool) {
	limit, offset, err := common.ParseLimitAndOffsetFromPath(c)
	if err != nil {
		common.ResponseError(http.StatusBadRequest, "Invalid limit/offset parameter", models.ErrCodeInvalidRequest, err, c)
		return listQuery{}, false
	}

	sortParam, err := models.ParseSortParam(c.Query("sort"))
	if err != nil {
		common.ResponseError(http.StatusBadRequest, "Invalid sort parameter", models.ErrCodeInvalidRequest, err, c)
		return listQuery{}, false
	}
	if err := sortParam.Validate(questionSortableColumns); err != nil {
		common.ResponseError(http.StatusBadRequest, "Invalid sort parameter", models.ErrCodeInvalidRequest, err, c)
		return listQuery{}, false
	}

	var orderByClauses []*string
	if !sortParam.IsEmpty() {
		orderByClauses = sortParam.ToOrderByClauses()
	} else {
		defaultOrder1 := fmt.Sprintf("%s DESC", schema.COMMON_CREATED_AT)
		defaultOrder2 := fmt.Sprintf("%s DESC", schema.QUESTION_ID)
		orderByClauses = []*string{&defaultOrder1, &defaultOrder2}
	}

	return listQuery{limit: uint64(limit), offset: uint64(offset), orderBy: orderByClauses}, true
}

// respondQuestionList writes the page of questions matching where, using the
// limit, offset and sort query parameters. A nil where matches all questions.
// Invalid parameters and database failures are written as error responses.
func (qc *Controller) respondQuestionList(c *gin.Context, where squirrel.Sqlizer) {
	query, ok := parseListQuery(c)
	if !ok {
		return
	}

	questions, err := qc.questionPeer.Select([]*string{}, where, query.orderBy, &query.limit, &query.offset)
	if err != nil {
		common.ResponseError(http.StatusInternalServerError, "Failed to fetch data from database", models.ErrCodeInternalError, err, c)
		return
	}

	common.ResponseSuccess(http.StatusOK, qc.convertToEntities(questions), c)
}
