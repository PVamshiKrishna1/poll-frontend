import { io } from 'socket.io-client'

class SocketService {
    constructor() {
        this.socket = null
        this.baseURL = this.getBaseURL()
    }

    getBaseURL() {
        if (process.env.NODE_ENV === "development") {
            return "http://localhost:3201"
        } else {
            return window.location.origin
        }
    }

    connect() {
        if (this.socket?.connected) return

        this.socket = io(this.baseURL, {
            transports: ['websocket', 'polling'],
            auth: {
                token: this.getAuthToken()
            }
        })

        this.socket.on('connect', () => {
            console.log('Socket connected:', this.socket.id)
        })

        this.socket.on('disconnect', () => {
            console.log('Socket disconnected')
        })

        this.socket.on('connect_error', (error) => {
            console.error('Socket connection error:', error)
        })
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect()
            this.socket = null
            console.log('Socket disconnected manually')
        }
    }

    getAuthToken() {
        try {
            const user = JSON.parse(localStorage.getItem("user"))
            return user?.token || localStorage.getItem("authToken")
        } catch (e) {
            return localStorage.getItem("authToken")
        }
    }

    // INSTRUCTOR METHODS - For viewing results and connected users
    joinPollResultsRoom(pollId) {
        if (!this.socket?.connected) this.connect()

        const roomName = `poll_${pollId}_results`
        this.socket.emit('join_poll_results', { pollId, roomName })
        console.log(`[SocketService] Instructor joined results room: ${roomName}`)
    }

    leavePollResultsRoom(pollId) {
        if (this.socket?.connected) {
            const roomName = `poll_${pollId}_results`
            this.socket.emit('leave_poll_results', { pollId, roomName })
            console.log(`[SocketService] Instructor left results room: ${roomName}`)
        }
    }

    onPollResultsUpdate(callback) {
        if (this.socket) {
            this.socket.on('poll_results_updated', (data) => {
                console.log(`[SocketService] Poll results update received:`, data)
                callback(data)
            })
        }
    }

    offPollResultsUpdate() {
        if (this.socket) {
            this.socket.off('poll_results_updated')
        }
    }

    // Connected clients tracking for instructors
    onConnectedClientsUpdate(callback) {
        if (this.socket) {
            this.socket.on('connected_clients', (data) => {
                console.log('[SocketService] Connected clients update:', data.clients);
                callback(data.clients);
            });
        }
    }

    offConnectedClientsUpdate() {
        if (this.socket) {
            this.socket.off('connected_clients');
        }
    }

    // STUDENT METHODS - For participating in polls/quizzes
    joinPollParticipation(pollId, userInfo) {
        if (!this.socket?.connected) this.connect()

        const participationRoom = `poll_${pollId}_participation`
        this.socket.emit('join_poll_participation', {
            pollId,
            roomName: participationRoom,
            userInfo
        })
        console.log(`[SocketService] Student joined participation room: ${participationRoom}`, userInfo)
    }

    leavePollParticipation(pollId) {
        if (this.socket?.connected) {
            const participationRoom = `poll_${pollId}_participation`
            this.socket.emit('leave_poll_participation', {
                pollId,
                roomName: participationRoom
            })
            console.log(`[SocketService] Student left participation room: ${participationRoom}`)
        }
    }

    // Submit individual question answers in real-time
    submitStudentAnswer(pollId, questionIndex, answer) {
        if (this.socket?.connected) {
            const user = this.getUserInfo()
            this.socket.emit('student_answer_submitted', {
                pollId,
                questionIndex,
                answer,
                userInfo: {
                    name: user?.firstName || user?.name || 'Anonymous',
                    email: user?.email,
                    id: user?.id
                },
                timestamp: new Date().toISOString()
            })
            console.log(`[SocketService] Student answer submitted via socket - Poll: ${pollId}, Question: ${questionIndex}, Answer: "${answer}"`)
        } else {
            console.warn('[SocketService] Cannot submit answer: socket not connected')
        }
    }

    onStudentAnswerSubmitted(callback) {
        if (this.socket) {
            this.socket.on('student_answer_submitted', (data) => {
                console.log(`[SocketService] Student answer submission event received:`, data)
                callback(data)
            })
        }
    }

    offStudentAnswerSubmitted() {
        if (this.socket) {
            this.socket.off('student_answer_submitted')
        }
    }

    // Poll completion notification
    emitPollCompleted(pollId, responses) {
        if (this.socket?.connected) {
            const user = this.getUserInfo()
            this.socket.emit('poll_completed', {
                pollId,
                responses,
                userInfo: {
                    name: user?.firstName || user?.name || 'Anonymous',
                    email: user?.email,
                    id: user?.id
                },
                timestamp: new Date().toISOString()
            })
            console.log(`[SocketService] Poll completion emitted for poll ${pollId}`)
        }
    }

    onPollCompleted(callback) {
        if (this.socket) {
            this.socket.on('poll_completed', (data) => {
                console.log(`[SocketService] Poll completion event received:`, data)
                callback(data)
            })
        }
    }

    offPollCompleted() {
        if (this.socket) {
            this.socket.off('poll_completed')
        }
    }

    // Real-time notifications for students
    onPollStarted(callback) {
        if (this.socket) {
            this.socket.on('poll_started', (data) => {
                console.log(`[SocketService] Poll started notification:`, data)
                callback(data)
            })
        }
    }

    onPollEnded(callback) {
        if (this.socket) {
            this.socket.on('poll_ended', (data) => {
                console.log(`[SocketService] Poll ended notification:`, data)
                callback(data)
            })
        }
    }

    // Utility methods
    getUserInfo() {
        try {
            return JSON.parse(localStorage.getItem("user"))
        } catch (e) {
            return null
        }
    }

    // Generic emit and listen methods
    emit(event, data) {
        if (this.socket?.connected) {
            this.socket.emit(event, data)
            console.log(`[SocketService] Event emitted: ${event}`, data)
        } else {
            console.warn(`[SocketService] Cannot emit event ${event}: socket not connected`)
        }
    }

    on(event, callback) {
        if (this.socket) {
            this.socket.on(event, callback)
            console.log(`[SocketService] Listening for event: ${event}`)
        }
    }

    off(event, callback = null) {
        if (this.socket) {
            if (callback) {
                this.socket.off(event, callback)
            } else {
                this.socket.off(event)
            }
            console.log(`[SocketService] Stopped listening for event: ${event}`)
        }
    }

    isConnected() {
        return this.socket?.connected || false
    }

    getSocketId() {
        return this.socket?.id || null
    }
}

export default new SocketService()