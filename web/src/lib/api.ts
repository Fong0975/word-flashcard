import {
  Word,
  WordDefinition,
  CreateWordRequest,
  UpdateWordRequest,
  WordsSearchParams,
  WordsRandomRequest,
  WordStatsResponse,
  WordPracticeLogEntry,
  WordTrendPoint,
  Question,
  CreateQuestionRequest,
  UpdateQuestionRequest,
  QuestionsSearchParams,
  QuestionsRandomRequest,
  QuestionStatsResponse,
  QuestionAnswerLogEntry,
  QuestionTrendPoint,
  Note,
  CreateNoteRequest,
  UpdateNoteRequest,
  NotesSearchParams,
} from '../types/api';
import { DataExportPayload, ImportSummary } from '../types/data-export';
import { BackupFile } from '../types/backups';
import { LogEntry, LogReadState, LogsQueryParams } from '../types/logs';
import {
  SearchFilter,
  ApiErrorCode,
  ApiErrorResponse,
  ApiRequestOptions,
} from '../types/base';

import { API_CONFIG, API_ENDPOINTS } from './api-config';

// Export/import move the entire database in one request, and a log download
// moves every log file, so they're given a longer default timeout than the
// rest of the API (still overridable via ApiRequestOptions.timeout).
const DATA_TRANSFER_TIMEOUT_MS = 60000;

// A dictionary lookup can include the backend's automatic retries against the
// upstream model (up to ~25s), so it needs a timeout that outlasts them.
export const DICTIONARY_LOOKUP_TIMEOUT_MS = 30000;

// Custom error class for API errors
export class ApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    message: string,
    public response?: unknown,
    public code?: ApiErrorCode,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Builds a `?limit=&offset=&sort=&rank=` query string from list/pagination
// params, omitting any parameter that isn't provided.
const buildListQueryString = (params: {
  limit?: number;
  offset?: number;
  sort?: string;
  rank?: string;
}): string => {
  const searchParams = new URLSearchParams();

  if (params.limit !== undefined) {
    searchParams.append('limit', params.limit.toString());
  }

  if (params.offset !== undefined) {
    searchParams.append('offset', params.offset.toString());
  }

  if (params.sort) {
    searchParams.append('sort', params.sort);
  }

  if (params.rank) {
    searchParams.append('rank', params.rank);
  }

  const query = searchParams.toString();
  return query ? `?${query}` : '';
};

// Builds the `?limit=&offset=&level=&from=&to=&keyword=` query string the
// log endpoints take. Levels go over as one comma-separated `level`
// parameter, matching the backend's ParseFilterParams.
const buildLogsQueryString = (params: LogsQueryParams): string => {
  const searchParams = new URLSearchParams();

  if (params.limit !== undefined) {
    searchParams.append('limit', params.limit.toString());
  }

  if (params.offset !== undefined) {
    searchParams.append('offset', params.offset.toString());
  }

  if (params.levels && params.levels.length > 0) {
    searchParams.append('level', params.levels.join(','));
  }

  if (params.from) {
    searchParams.append('from', params.from);
  }

  if (params.to) {
    searchParams.append('to', params.to);
  }

  if (params.keyword) {
    searchParams.append('keyword', params.keyword);
  }

  const query = searchParams.toString();
  return query ? `?${query}` : '';
};

// Base API service class
class ApiService {
  private baseURL: string;
  private defaultOptions: RequestInit;

  constructor() {
    this.baseURL = API_CONFIG.baseURL;
    this.defaultOptions = {
      headers: API_CONFIG.headers,
    };
  }

  /**
   * Sends a request and hands the successful response to `parse`.
   *
   * Owns everything the body format does not affect: option merging, the
   * timeout, and turning HTTP, timeout and network failures into `ApiError`.
   * Parsing runs inside the same error handling, so a body that fails to
   * read is reported the same way as a failed fetch.
   *
   * @param endpoint - Path appended to the API base URL.
   * @param options - Fetch options plus the per-request API options.
   * @param parse - Reads the body of a successful response.
   * @returns Whatever `parse` resolves to.
   */
  private async execute<T>(
    endpoint: string,
    options: RequestInit & ApiRequestOptions,
    parse: (response: Response) => Promise<T>,
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    // Merge default options with provided options
    const requestOptions: RequestInit = {
      ...this.defaultOptions,
      ...options,
      headers: {
        ...this.defaultOptions.headers,
        ...options.headers,
      },
    };

    // Add timeout support
    const timeout = options.timeout || API_CONFIG.timeout;
    const controller = new AbortController();

    // Use provided signal if available, otherwise use timeout signal
    if (options.signal) {
      requestOptions.signal = options.signal;
    } else {
      requestOptions.signal = controller.signal;
      setTimeout(() => controller.abort(), timeout);
    }

    try {
      const response = await fetch(url, requestOptions);

      // Handle HTTP errors
      if (!response.ok) {
        let errorMessage: string;
        let errorCode: ApiErrorCode | undefined;
        try {
          const errorData: ApiErrorResponse = await response.json();
          errorMessage = errorData.error || response.statusText;
          errorCode = errorData.code;
        } catch {
          errorMessage = response.statusText || 'Unknown error occurred';
        }

        throw new ApiError(
          response.status,
          response.statusText,
          errorMessage,
          response,
          errorCode,
        );
      }

      return await parse(response);
    } catch (error) {
      // Handle fetch errors (network, timeout, etc.)
      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiError(0, 'Request Timeout', 'Request timed out');
      }

      throw new ApiError(
        0,
        'Network Error',
        error instanceof Error ? error.message : 'Unknown error',
      );
    }
  }

  // Generic request method
  private async request<T>(
    endpoint: string,
    options: RequestInit & ApiRequestOptions = {},
  ): Promise<T> {
    return this.execute<T>(endpoint, options, async response => {
      // Handle empty responses
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        return {} as T;
      }

      return await response.json();
    });
  }

  // GET request for a binary/file body, which `request` would discard as a
  // non-JSON response.
  private async requestBlob(
    endpoint: string,
    options?: ApiRequestOptions,
  ): Promise<Blob> {
    return this.execute<Blob>(
      endpoint,
      { method: 'GET', ...options },
      response => response.blob(),
    );
  }

  // GET request
  private async get<T>(
    endpoint: string,
    options?: ApiRequestOptions,
  ): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', ...options });
  }

  // POST request
  private async post<T>(
    endpoint: string,
    data?: unknown,
    options?: ApiRequestOptions,
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
      ...options,
    });
  }

  // PUT request
  private async put<T>(
    endpoint: string,
    data?: unknown,
    options?: ApiRequestOptions,
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
      ...options,
    });
  }

  // DELETE request
  private async delete<T>(
    endpoint: string,
    options?: ApiRequestOptions,
  ): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', ...options });
  }

  async getInformation(
    options?: ApiRequestOptions,
  ): Promise<{ version: string }> {
    return this.get<{ version: string }>(API_ENDPOINTS.information, options);
  }

  // Words API methods

  async searchWords(
    params: WordsSearchParams = {},
    options?: ApiRequestOptions,
  ): Promise<Word[]> {
    const endpoint = `${API_ENDPOINTS.wordsSearch}${buildListQueryString(params)}`;

    // If searchFilter is provided, send it in the request body
    // If no searchFilter (empty search), send empty body to get all words
    const requestBody = params.searchFilter ? params.searchFilter : {};

    return this.post<Word[]>(endpoint, requestBody, options);
  }

  async getRandomWords(
    request: WordsRandomRequest,
    options?: ApiRequestOptions,
  ): Promise<Word[]> {
    return this.post<Word[]>(API_ENDPOINTS.wordsRandom, request, options);
  }

  async getWordsCount(
    searchFilter?: SearchFilter,
    options?: ApiRequestOptions,
  ): Promise<{ count: number }> {
    return this.post<{ count: number }>(
      API_ENDPOINTS.wordsCount,
      searchFilter || {},
      options,
    );
  }

  async createWord(
    wordData: CreateWordRequest,
    options?: ApiRequestOptions,
  ): Promise<Word> {
    return this.post<Word>(API_ENDPOINTS.words, wordData, options);
  }

  async updateWordFields(
    id: number,
    wordData: UpdateWordRequest,
    options?: ApiRequestOptions,
  ): Promise<Word> {
    return this.put<Word>(`${API_ENDPOINTS.words}/${id}`, wordData, options);
  }

  async deleteWord(id: number, options?: ApiRequestOptions): Promise<void> {
    await this.delete<void>(`${API_ENDPOINTS.words}/${id}`, options);
  }

  async addDefinition(
    wordId: number,
    definition: Partial<WordDefinition>,
    options?: ApiRequestOptions,
  ): Promise<WordDefinition> {
    return this.post<WordDefinition>(
      API_ENDPOINTS.wordDefinition(wordId),
      definition,
      options,
    );
  }

  async updateDefinition(
    definitionId: number,
    definition: Partial<WordDefinition>,
    options?: ApiRequestOptions,
  ): Promise<WordDefinition> {
    return this.put<WordDefinition>(
      API_ENDPOINTS.updateDefinition(definitionId),
      definition,
      options,
    );
  }

  async deleteDefinition(
    definitionId: number,
    options?: ApiRequestOptions,
  ): Promise<void> {
    await this.delete<void>(
      API_ENDPOINTS.deleteDefinition(definitionId),
      options,
    );
  }

  // Questions API methods

  async searchQuestions(
    params: QuestionsSearchParams = {},
    options?: ApiRequestOptions,
  ): Promise<Question[]> {
    const endpoint = `${API_ENDPOINTS.questionsSearch}${buildListQueryString(params)}`;

    // An empty body returns all questions
    const requestBody = params.searchFilter ? params.searchFilter : {};

    return this.post<Question[]>(endpoint, requestBody, options);
  }

  async getQuestion(
    id: number,
    options?: ApiRequestOptions,
  ): Promise<Question> {
    return this.get<Question>(API_ENDPOINTS.questionById(id), options);
  }

  async createQuestion(
    questionData: CreateQuestionRequest,
    options?: ApiRequestOptions,
  ): Promise<Question> {
    return this.post<Question>(API_ENDPOINTS.questions, questionData, options);
  }

  async updateQuestion(
    id: number,
    questionData: UpdateQuestionRequest,
    options?: ApiRequestOptions,
  ): Promise<Question> {
    return this.put<Question>(
      API_ENDPOINTS.questionById(id),
      questionData,
      options,
    );
  }

  /**
   * Updates only a question's reminder note, leaving its content and practice
   * statistics untouched. An empty string clears the note.
   */
  async updateQuestionReminder(
    id: number,
    reminder: string,
    options?: ApiRequestOptions,
  ): Promise<Question> {
    return this.put<Question>(
      API_ENDPOINTS.questionById(id),
      { reminder },
      options,
    );
  }

  async deleteQuestion(id: number, options?: ApiRequestOptions): Promise<void> {
    await this.delete<void>(API_ENDPOINTS.questionById(id), options);
  }

  async getRandomQuestions(
    request: QuestionsRandomRequest,
    options?: ApiRequestOptions,
  ): Promise<Question[]> {
    return this.post<Question[]>(
      API_ENDPOINTS.questionsRandom,
      request,
      options,
    );
  }

  async getQuestionsCount(
    searchFilter?: SearchFilter,
    options?: ApiRequestOptions,
  ): Promise<{ count: number }> {
    return this.post<{ count: number }>(
      API_ENDPOINTS.questionsCount,
      searchFilter || {},
      options,
    );
  }

  async getWordStats(options?: ApiRequestOptions): Promise<WordStatsResponse> {
    return this.get<WordStatsResponse>(API_ENDPOINTS.wordsStats, options);
  }

  async getWordLogs(
    id: number,
    limit?: number,
    options?: ApiRequestOptions,
  ): Promise<WordPracticeLogEntry[]> {
    const query = limit !== undefined ? `?limit=${limit}` : '';
    return this.get<WordPracticeLogEntry[]>(
      `${API_ENDPOINTS.wordLogs(id)}${query}`,
      options,
    );
  }

  async getWordsTrend(
    days?: number,
    options?: ApiRequestOptions,
  ): Promise<WordTrendPoint[]> {
    const query = days !== undefined ? `?days=${days}` : '';
    return this.get<WordTrendPoint[]>(
      `${API_ENDPOINTS.wordsTrend}${query}`,
      options,
    );
  }

  async getQuestionStats(
    options?: ApiRequestOptions,
  ): Promise<QuestionStatsResponse> {
    return this.get<QuestionStatsResponse>(
      API_ENDPOINTS.questionsStats,
      options,
    );
  }

  async getQuestionLogs(
    id: number,
    limit?: number,
    options?: ApiRequestOptions,
  ): Promise<QuestionAnswerLogEntry[]> {
    const query = limit !== undefined ? `?limit=${limit}` : '';
    return this.get<QuestionAnswerLogEntry[]>(
      `${API_ENDPOINTS.questionLogs(id)}${query}`,
      options,
    );
  }

  async getQuestionsTrend(
    days?: number,
    options?: ApiRequestOptions,
  ): Promise<QuestionTrendPoint[]> {
    const query = days !== undefined ? `?days=${days}` : '';
    return this.get<QuestionTrendPoint[]>(
      `${API_ENDPOINTS.questionsTrend}${query}`,
      options,
    );
  }

  // Note API methods
  async searchNotes(
    params: NotesSearchParams = {},
    options?: ApiRequestOptions,
  ): Promise<Note[]> {
    // Note: unlike the other list endpoints, this one does not forward `sort`.
    const endpoint = `${API_ENDPOINTS.notesSearch}${buildListQueryString({ limit: params.limit, offset: params.offset })}`;
    const requestBody = params.searchFilter ? params.searchFilter : {};

    return this.post<Note[]>(endpoint, requestBody, options);
  }

  async getNote(id: number, options?: ApiRequestOptions): Promise<Note> {
    return this.get<Note>(API_ENDPOINTS.noteById(id), options);
  }

  async createNote(
    noteData: CreateNoteRequest,
    options?: ApiRequestOptions,
  ): Promise<Note> {
    return this.post<Note>(API_ENDPOINTS.notes, noteData, options);
  }

  async updateNote(
    id: number,
    noteData: UpdateNoteRequest,
    options?: ApiRequestOptions,
  ): Promise<Note> {
    return this.put<Note>(API_ENDPOINTS.noteById(id), noteData, options);
  }

  async deleteNote(id: number, options?: ApiRequestOptions): Promise<void> {
    await this.delete<void>(API_ENDPOINTS.noteById(id), options);
  }

  async getNotesCount(options?: ApiRequestOptions): Promise<{ count: number }> {
    return this.get<{ count: number }>(API_ENDPOINTS.notesCount, options);
  }

  // Data export/import methods

  async exportData(options?: ApiRequestOptions): Promise<DataExportPayload> {
    return this.get<DataExportPayload>(API_ENDPOINTS.dataExport, {
      timeout: DATA_TRANSFER_TIMEOUT_MS,
      ...options,
    });
  }

  async importData(
    payload: DataExportPayload,
    options?: ApiRequestOptions,
  ): Promise<ImportSummary> {
    return this.post<ImportSummary>(API_ENDPOINTS.dataImport, payload, {
      timeout: DATA_TRANSFER_TIMEOUT_MS,
      ...options,
    });
  }

  async getBackupFiles(options?: ApiRequestOptions): Promise<BackupFile[]> {
    return this.get<BackupFile[]>(API_ENDPOINTS.dataBackups, options);
  }

  async triggerBackup(options?: ApiRequestOptions): Promise<BackupFile> {
    return this.post<BackupFile>(
      API_ENDPOINTS.dataBackups,
      {},
      {
        timeout: DATA_TRANSFER_TIMEOUT_MS,
        ...options,
      },
    );
  }

  // Backend log viewer API methods
  async getLogs(
    params: LogsQueryParams = {},
    options?: ApiRequestOptions,
  ): Promise<LogEntry[]> {
    const endpoint = `${API_ENDPOINTS.logs}${buildLogsQueryString(params)}`;

    return this.get<LogEntry[]>(endpoint, options);
  }

  async getLogsCount(
    params: LogsQueryParams = {},
    options?: ApiRequestOptions,
  ): Promise<{ count: number }> {
    // limit/offset are meaningless for a count, so they're dropped rather
    // than sent for the backend to ignore.
    const { levels, from, to, keyword } = params;
    const endpoint = `${API_ENDPOINTS.logsCount}${buildLogsQueryString({ levels, from, to, keyword })}`;

    return this.get<{ count: number }>(endpoint, options);
  }

  async getUnreadLogsCount(
    options?: ApiRequestOptions,
  ): Promise<{ count: number }> {
    return this.get<{ count: number }>(API_ENDPOINTS.logsUnread, options);
  }

  async markLogsRead(options?: ApiRequestOptions): Promise<LogReadState> {
    return this.post<LogReadState>(API_ENDPOINTS.logsRead, {}, options);
  }

  /**
   * Downloads every backend log file in one request.
   *
   * The backend answers with the plain `.log` file when there is only one,
   * and with a zip archive once rotated siblings exist; the blob's `type`
   * tells the two apart.
   *
   * @param options - Per-request overrides (timeout, headers, signal).
   * @returns The file contents, typed by the response's Content-Type.
   */
  async downloadLogs(options?: ApiRequestOptions): Promise<Blob> {
    return this.requestBlob(API_ENDPOINTS.logsDownload, {
      timeout: DATA_TRANSFER_TIMEOUT_MS,
      ...options,
    });
  }

  // Dictionary API methods
  async lookupWord<T = unknown>(
    word: string,
    options?: ApiRequestOptions,
  ): Promise<T> {
    return this.get<T>(API_ENDPOINTS.dictionaryLookup(word), {
      timeout: DICTIONARY_LOOKUP_TIMEOUT_MS,
      ...options,
    });
  }
}

// Export singleton instance
export const apiService = new ApiService();
