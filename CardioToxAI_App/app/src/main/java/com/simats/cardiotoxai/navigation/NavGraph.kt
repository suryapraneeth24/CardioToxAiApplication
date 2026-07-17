package com.simats.cardiotoxai.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.People
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.People
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.simats.cardiotoxai.ui.screens.*
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel
import com.simats.cardiotoxai.viewmodel.AuthViewModel

// ─── Bottom Nav Item Definition ───────────────────────────────────────────────

private data class BottomNavItem(
    val route: String,
    val label: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector
)

private val bottomNavItems = listOf(
    BottomNavItem(Screen.Dashboard.route, "Home", Icons.Filled.Home, Icons.Outlined.Home),
    BottomNavItem(Screen.PatientList.route, "Patients", Icons.Filled.People, Icons.Outlined.People),
    BottomNavItem("history_tab", "History", Icons.Filled.History, Icons.Outlined.History),
    BottomNavItem(Screen.Settings.route, "Settings", Icons.Filled.Settings, Icons.Outlined.Settings),
)

private val Purple700 = Color(0xFF0048F8)

// Routes where bottom nav should be visible
private val bottomNavRoutes = setOf(
    Screen.Dashboard.route,
    Screen.PatientList.route,
    "history_tab",
    Screen.PatientHistory.route,
    Screen.Settings.route
)

// ─── Root Nav Graph ────────────────────────────────────────────────────────────

@Composable
fun CardioToxNavGraph(
    authViewModel: AuthViewModel,
    analysisViewModel: AnalysisViewModel
) {
    val navController = rememberNavController()
    val session by authViewModel.session.collectAsState()

    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route

    val showBottomNav = currentRoute in bottomNavRoutes

    Scaffold(
        containerColor = Color(0xFFF5F3FF),
        bottomBar = {
            if (showBottomNav) {
                NavigationBar(
                    containerColor = Color.White,
                    tonalElevation = androidx.compose.ui.unit.Dp(4f)
                ) {
                    bottomNavItems.forEach { item ->
                        val selected = if (item.route == "history_tab") {
                            currentRoute?.startsWith("patient_history") == true
                        } else {
                            currentRoute == item.route
                        }
                        NavigationBarItem(
                            selected = selected,
                            onClick = {
                                if (item.route == "history_tab") {
                                    val doctorId = session?.id ?: return@NavigationBarItem
                                    navController.navigate(Screen.PatientHistory.createRoute(doctorId)) {
                                        popUpTo(navController.graph.findStartDestination().id) {
                                            saveState = true
                                        }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                } else {
                                    navController.navigate(item.route) {
                                        popUpTo(navController.graph.findStartDestination().id) {
                                            saveState = true
                                        }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                }
                            },
                            icon = {
                                Icon(
                                    imageVector = if (selected) item.selectedIcon else item.unselectedIcon,
                                    contentDescription = item.label
                                )
                            },
                            label = {
                                Text(
                                    item.label,
                                    fontSize = 11.sp,
                                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal
                                )
                            },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = Purple700,
                                selectedTextColor = Purple700,
                                indicatorColor = Color(0xFFEAF2FF),
                                unselectedIconColor = Color(0xFF9CA3AF),
                                unselectedTextColor = Color(0xFF9CA3AF)
                            )
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = Screen.Splash.route,
            modifier = Modifier.padding(innerPadding)
        ) {
            // ─── Auth Flow ──────────────────────────────────────────────────
            composable(Screen.Splash.route) {
                SplashScreen(
                    isLoggedIn = session != null,
                    onNavigateToLogin = {
                        navController.navigate(Screen.Login.route) {
                            popUpTo(Screen.Splash.route) { inclusive = true }
                        }
                    },
                    onNavigateToDashboard = {
                        navController.navigate(Screen.Dashboard.route) {
                            popUpTo(Screen.Splash.route) { inclusive = true }
                        }
                    }
                )
            }

            composable(Screen.Login.route) {
                LoginScreen(
                    authViewModel = authViewModel,
                    onNavigateToDashboard = {
                        navController.navigate(Screen.Dashboard.route) {
                            popUpTo(Screen.Login.route) { inclusive = true }
                        }
                    },
                    onNavigateToRegister = { navController.navigate(Screen.Register.route) },
                    onNavigateToForgotPassword = { navController.navigate(Screen.ForgotPassword.route) }
                )
            }

            composable(Screen.Register.route) {
                RegisterScreen(
                    authViewModel = authViewModel,
                    onNavigateToLogin = { navController.popBackStack() },
                    onNavigateToOtp = { email ->
                        navController.navigate(Screen.OtpVerification.createRoute(email, "register"))
                    }
                )
            }

            composable(Screen.ForgotPassword.route) {
                ForgotPasswordScreen(
                    authViewModel = authViewModel,
                    onNavigateToOtp = { email ->
                        navController.navigate(Screen.OtpVerification.createRoute(email, "reset"))
                    },
                    onNavigateBack = { navController.popBackStack() }
                )
            }

            composable(
                route = Screen.OtpVerification.route,
                arguments = listOf(
                    navArgument("email") { type = NavType.StringType },
                    navArgument("purpose") { type = NavType.StringType }
                )
            ) { backStackEntry ->
                OtpVerificationScreen(
                    email = backStackEntry.arguments?.getString("email") ?: "",
                    purpose = backStackEntry.arguments?.getString("purpose") ?: "register",
                    authViewModel = authViewModel,
                    onNavigateToResetPassword = { email, otp ->
                        navController.navigate(Screen.ResetPassword.createRoute(email, otp))
                    },
                    onNavigateToLogin = {
                        navController.navigate(Screen.Login.route) {
                            popUpTo(Screen.Register.route) { inclusive = true }
                        }
                    }
                )
            }

            composable(
                route = Screen.ResetPassword.route,
                arguments = listOf(
                    navArgument("email") { type = NavType.StringType },
                    navArgument("otp") { type = NavType.StringType }
                )
            ) { backStackEntry ->
                ResetPasswordScreen(
                    email = backStackEntry.arguments?.getString("email") ?: "",
                    otp = backStackEntry.arguments?.getString("otp") ?: "",
                    authViewModel = authViewModel,
                    onNavigateToLogin = {
                        navController.navigate(Screen.Login.route) { popUpTo(0) }
                    }
                )
            }

            // ─── Main App Flow (with bottom nav) ───────────────────────────
            composable(Screen.Dashboard.route) {
                DashboardScreen(
                    session = session,
                    analysisViewModel = analysisViewModel,
                    onNavigateToPatientList = { navController.navigate(Screen.PatientList.route) },
                    onNavigateToRegisterPatient = { navController.navigate(Screen.RegisterPatient.createRoute()) },
                    // Analyze goes to patient list so doctor picks existing patient
                    onNavigateToAnalyze = { navController.navigate(Screen.PatientList.route) },
                    onNavigateToHistory = { patientId ->
                        navController.navigate(Screen.PatientHistory.createRoute(patientId))
                    },
                    onNavigateToReport = { recordId ->
                        navController.navigate(Screen.ClinicalReport.createRoute(recordId))
                    },
                    onNavigateToSettings = { navController.navigate(Screen.Settings.route) },
                    onLogout = {
                        authViewModel.logout()
                        navController.navigate(Screen.Login.route) { popUpTo(0) }
                    }
                )
            }

            composable(Screen.PatientList.route) {
                PatientListScreen(
                    session = session,
                    analysisViewModel = analysisViewModel,
                    onNavigateToRegisterPatient = { navController.navigate(Screen.RegisterPatient.createRoute()) },
                    onNavigateToUpload = { patientId ->
                        navController.navigate(Screen.UploadReports.createRoute(patientId))
                    },
                    onNavigateToHistory = { patientId ->
                        navController.navigate(Screen.PatientHistory.createRoute(patientId))
                    },
                    onNavigateBack = { navController.popBackStack() }
                )
            }

            composable(
                route = Screen.RegisterPatient.route,
                arguments = listOf(
                    navArgument("patientId") { type = NavType.StringType; defaultValue = "" }
                )
            ) { backStackEntry ->
                val pId = backStackEntry.arguments?.getString("patientId") ?: ""
                RegisterPatientScreen(
                    patientId = pId.ifEmpty { null },
                    session = session,
                    analysisViewModel = analysisViewModel,
                    onNavigateToUpload = { patientId ->
                        navController.navigate(Screen.UploadReports.createRoute(patientId))
                    },
                    onNavigateBack = { navController.popBackStack() }
                )
            }

            composable(
                route = Screen.UploadReports.route,
                arguments = listOf(navArgument("patientId") { type = NavType.StringType })
            ) { backStackEntry ->
                UploadReportsScreen(
                    patientId = backStackEntry.arguments?.getString("patientId") ?: "",
                    analysisViewModel = analysisViewModel,
                    onNavigateToOcrProcessing = { patientId ->
                        navController.navigate(Screen.OcrProcessing.createRoute(patientId))
                    },
                    onNavigateBack = { navController.popBackStack() }
                )
            }

            composable(
                route = Screen.OcrProcessing.route,
                arguments = listOf(navArgument("patientId") { type = NavType.StringType })
            ) { backStackEntry ->
                OcrProcessingScreen(
                    patientId = backStackEntry.arguments?.getString("patientId") ?: "",
                    analysisViewModel = analysisViewModel,
                    onNavigateToVerification = { patientId ->
                        navController.navigate(Screen.OcrVerification.createRoute(patientId))
                    }
                )
            }

            composable(
                route = Screen.OcrVerification.route,
                arguments = listOf(navArgument("patientId") { type = NavType.StringType })
            ) { backStackEntry ->
                OcrVerificationScreen(
                    patientId = backStackEntry.arguments?.getString("patientId") ?: "",
                    analysisViewModel = analysisViewModel,
                    onNavigateToAiPrediction = { patientId ->
                        navController.navigate(Screen.AiPrediction.createRoute(patientId))
                    },
                    onNavigateBack = { navController.popBackStack() }
                )
            }

            composable(
                route = Screen.AiPrediction.route,
                arguments = listOf(navArgument("patientId") { type = NavType.StringType })
            ) { backStackEntry ->
                AiPredictionScreen(
                    patientId = backStackEntry.arguments?.getString("patientId") ?: "",
                    session = session,
                    analysisViewModel = analysisViewModel,
                    onNavigateToReport = { recordId ->
                        navController.navigate(Screen.ClinicalReport.createRoute(recordId)) {
                            popUpTo(Screen.Dashboard.route)
                        }
                    }
                )
            }

            composable(
                route = Screen.ClinicalReport.route,
                arguments = listOf(navArgument("recordId") { type = NavType.StringType })
            ) { backStackEntry ->
                ClinicalReportScreen(
                    recordId = backStackEntry.arguments?.getString("recordId") ?: "",
                    analysisViewModel = analysisViewModel,
                    onNavigateBack = { navController.popBackStack() },
                    onNavigateToDashboard = {
                        navController.navigate(Screen.Dashboard.route) { popUpTo(0) }
                    }
                )
            }

            composable(
                route = Screen.PatientHistory.route,
                arguments = listOf(navArgument("patientId") { type = NavType.StringType })
            ) { backStackEntry ->
                PatientHistoryScreen(
                    patientId = backStackEntry.arguments?.getString("patientId") ?: "",
                    session = session,
                    analysisViewModel = analysisViewModel,
                    onNavigateToReport = { recordId ->
                        navController.navigate(Screen.ClinicalReport.createRoute(recordId))
                    },
                    onEditPatient = { id ->
                        navController.navigate(Screen.RegisterPatient.createRoute(id))
                    },
                    onNavigateBack = { navController.popBackStack() }
                )
            }

            composable(Screen.Settings.route) {
                SettingsScreen(
                    authViewModel = authViewModel,
                    onNavigateBack = { navController.popBackStack() },
                    onLogout = {
                        authViewModel.logout()
                        navController.navigate(Screen.Login.route) { popUpTo(0) }
                    }
                )
            }
        }
    }
}
