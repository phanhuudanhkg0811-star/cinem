import { httpClient } from '../api/httpClient'

const MOCK_BOT_ENABLED = import.meta.env.VITE_MOCK_BOT === 'true'

const MOCK_RESPONSES = [
  {
    keywords: ['diễn xuất', 'khen', 'review', 'nhận xét'],
    answer:
      'Khán giả đánh giá rất tích cực về chiều sâu nhân vật và diễn xuất tự nhiên của dàn diễn viên chính [1]. Một số nhận xét nổi bật khen ngợi nhịp phim chắc tay và cảm xúc ở nửa sau [2].',
    sources: [
      {
        citation: 1,
        score: 0.8742,
        chunk_id: 'review-101-0',
        source: 'Review phim • Điểm 5/5',
        text: 'Diễn xuất của nam chính cực kỳ thuyết phục, đặc biệt là các phân đoạn nội tâm ở hồi cuối.',
        start: 0,
        end: 94
      },
      {
        citation: 2,
        score: 0.8215,
        chunk_id: 'review-104-0',
        source: 'Review phim • Điểm 4/5',
        text: 'Nhịp phim chắc tay, âm thanh rạp rất đã, dàn diễn viên phụ cũng làm tròn vai.',
        start: 0,
        end: 82
      }
    ]
  },
  {
    keywords: ['viễn tưởng', 'sci-fi', 'khoa học'],
    answer:
      'Hiện hệ thống ghi nhận các tựa phim thuộc thể loại Khoa học viễn tưởng với phần hình ảnh và âm thanh được đánh giá cao [1]. Bạn có thể xem chi tiết lịch chiếu ngay tại trang Phim.',
    sources: [
      {
        citation: 1,
        score: 0.853,
        chunk_id: 'movie-12-0',
        source: 'Thông tin phim • Khoa học viễn tưởng',
        text: 'Thể loại: Khoa học viễn tưởng, Hành động. Điểm trung bình: 4.6/5 từ đánh giá khán giả.',
        start: 0,
        end: 88
      }
    ]
  }
]

function buildMockReply(question) {
  const normalized = question.toLowerCase()
  const matched = MOCK_RESPONSES.find((entry) =>
    entry.keywords.some((kw) => normalized.includes(kw))
  )

  if (matched) {
    return {
      question,
      answer: matched.answer,
      sources: matched.sources
    }
  }

  return {
    question,
    answer:
      'Hiện tại đây là dữ liệu mô phỏng (VITE_MOCK_BOT=true). Khi kết nối với dịch vụ RAG, CinemBot sẽ tra cứu trực tiếp từ mô tả phim và nhận xét khán giả để trả lời kèm nguồn trích dẫn.',
    sources: []
  }
}

function normalizeBotResponse(payload, fallbackQuestion) {
  const data = payload ?? {}
  return {
    question: data.question || fallbackQuestion,
    answer: data.answer || 'Xin lỗi, mình chưa tìm thấy thông tin phù hợp trong dữ liệu phim.',
    sources: Array.isArray(data.sources) ? data.sources : []
  }
}

/**
 * Send a question to the CinemBot RAG endpoint.
 * Falls back to mock responses only when VITE_MOCK_BOT=true.
 */
export async function askCinemBot({ question, topK = 4, signal }) {
  const trimmed = question.trim()
  if (!trimmed) {
    throw new Error('Vui lòng nhập câu hỏi trước khi gửi.')
  }

  if (MOCK_BOT_ENABLED) {
    await new Promise((resolve) => setTimeout(resolve, 550))
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError')
    }
    return buildMockReply(trimmed)
  }

  const data = await httpClient.post(
    '/bot/chat',
    { question: trimmed, topK },
    { signal, timeout: 30000 }
  )

  return normalizeBotResponse(data, trimmed)
}
