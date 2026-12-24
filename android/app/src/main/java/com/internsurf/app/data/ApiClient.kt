package com.internsurf.app.data

import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.*

interface InternsurfApi {
    @GET("internship")
    suspend fun getInternships(): List<Map<String, Any>>

    @GET("job")
    suspend fun getJobs(): List<Map<String, Any>>

    @GET("courses")
    suspend fun getCourses(): List<Map<String, Any>>

    @GET("community/feed")
    suspend fun getCommunityFeed(@Query("uid") uid: String? = null): List<Map<String, Any>>

    @GET("recommendations/{uid}")
    suspend fun getRecommendations(@Path("uid") uid: String): Map<String, Any>

    @GET("career/roadmaps")
    suspend fun getRoadmaps(): List<Map<String, Any>>

    @POST("auth/sync")
    suspend fun syncAuth(@Body body: Map<String, Any>): Map<String, Any>
}

object ApiClient {
    // Emulator maps localhost:5000 to 10.0.2.2:5000
    private const val BASE_URL = "http://10.0.2.2:5000/api/"

    val api: InternsurfApi by lazy {
        Retrofit.Builder()
            .baseUrl(BASE_URL)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(InternsurfApi::class.java)
    }
}
