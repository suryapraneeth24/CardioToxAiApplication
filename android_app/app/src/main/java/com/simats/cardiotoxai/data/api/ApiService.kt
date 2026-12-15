package com.simats.cardiotoxai.data.api

import com.simats.cardiotoxai.data.api.models.*
import okhttp3.MultipartBody
import okhttp3.RequestBody
import retrofit2.Response
import retrofit2.http.*

interface ApiService {

    @POST(NetworkConfig.LOGIN)
    suspend fun login(@Body request: LoginRequest): Response<LoginResponse>

    @POST(NetworkConfig.REGISTER)
    suspend fun register(@Body request: RegisterRequest): Response<BaseResponse>

    @POST(NetworkConfig.SEND_OTP)
    suspend fun sendOtp(@Body request: SendOtpRequest): Response<BaseResponse>

    @POST(NetworkConfig.VERIFY_OTP)
    suspend fun verifyOtp(@Body request: VerifyOtpRequest): Response<BaseResponse>

    @POST(NetworkConfig.UPDATE_PASSWORD)
    suspend fun updatePassword(@Body request: UpdatePasswordRequest): Response<BaseResponse>

    @POST(NetworkConfig.UPDATE_PROFILE)
    suspend fun updateProfile(@Body request: UpdateProfileRequest): Response<LoginResponse>

    @POST(NetworkConfig.SAVE_RECORD)
    suspend fun saveRecord(@Body request: SaveRecordRequest): Response<BaseResponse>

    @GET(NetworkConfig.GET_RECORDS)
    suspend fun getRecords(@Query("user_id") userId: String): Response<GetRecordsResponse>

    @POST(NetworkConfig.DELETE_RECORD)
    suspend fun deleteRecord(@Body request: DeleteRecordRequest): Response<BaseResponse>

    @POST(NetworkConfig.PATIENTS)
    suspend fun savePatient(@Body request: PatientRequest): Response<SavePatientResponse>

    @GET(NetworkConfig.PATIENTS)
    suspend fun getPatients(@Query("doctor_id") doctorId: String): Response<GetPatientsResponse>

    @HTTP(method = "DELETE", path = NetworkConfig.PATIENTS, hasBody = true)
    suspend fun deletePatient(@Body request: DeletePatientRequest): Response<BaseResponse>

    @Multipart
    @POST(NetworkConfig.UPLOAD_DOCUMENT)
    suspend fun uploadDocument(
        @Part("patient_id") patientId: RequestBody,
        @Part("record_id") recordId: RequestBody,
        @Part("doc_type") docType: RequestBody,
        @Part file: MultipartBody.Part
    ): Response<UploadDocumentResponse>
}
