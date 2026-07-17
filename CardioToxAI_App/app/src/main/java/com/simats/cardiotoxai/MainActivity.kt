package com.simats.cardiotoxai

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.lifecycle.viewmodel.compose.viewModel
import com.simats.cardiotoxai.navigation.CardioToxNavGraph
import com.simats.cardiotoxai.ui.theme.CardioToxAITheme
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel
import com.simats.cardiotoxai.viewmodel.AuthViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            CardioToxAITheme {
                val authViewModel: AuthViewModel = viewModel()
                val analysisViewModel: AnalysisViewModel = viewModel()
                CardioToxNavGraph(
                    authViewModel = authViewModel,
                    analysisViewModel = analysisViewModel
                )
            }
        }
    }
}