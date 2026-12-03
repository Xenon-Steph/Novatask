<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\{AuthController,BillingController,ProjectController,TaskController,WorkspaceController,AiController};

// Accès public : mot de passe oublié, réinitialisation et lien de vérification reçu par e-mail.
Route::post('/forgot-password',[AuthController::class,'forgotPassword'])->middleware('throttle:3,1');
Route::post('/reset-password',[AuthController::class,'resetPassword'])->middleware('throttle:5,1');
Route::get('/email/verify/{id}/{hash}',[AuthController::class,'verifyEmail'])->middleware(['signed','throttle:6,1'])->name('verification.verify');

Route::middleware('auth:sanctum')->group(function () {
 // Accessibles même si l'adresse e-mail n'est pas encore vérifiée.
 Route::get('/me',[AuthController::class,'me']);
 Route::post('/email/verification-notification',[AuthController::class,'resendVerification'])->middleware('throttle:3,1')->name('verification.send');

 // Tout le reste exige une adresse e-mail vérifiée.
 Route::middleware('verified')->group(function () {
  Route::get('/workspaces',[WorkspaceController::class,'index']);
  Route::post('/workspaces',[WorkspaceController::class,'store'])->middleware(['subscribed','throttle:20,1']);
  Route::get('/workspaces/{workspace}/members',[WorkspaceController::class,'members']);
  Route::post('/workspaces/{workspace}/members',[WorkspaceController::class,'addMember'])->middleware(['subscribed','throttle:10,1']);
  Route::delete('/workspaces/{workspace}/members/{user}',[WorkspaceController::class,'removeMember']);
  Route::post('/ai/plan',[AiController::class,'plan'])->middleware(['subscribed','throttle:6,1']);
  Route::get('/billing',[BillingController::class,'show']);
  Route::post('/billing/checkout',[BillingController::class,'checkout'])->middleware('throttle:5,1');
  Route::post('/billing/portal',[BillingController::class,'portal'])->middleware('throttle:5,1');
  Route::apiResource('projects',ProjectController::class)->except(['show']);
  Route::get('/stats',[TaskController::class,'stats']);
  Route::post('/tasks/{task}/focus/start',[TaskController::class,'focusStart']);
  Route::post('/tasks/{task}/focus/{session}/finish',[TaskController::class,'focusFinish']);
  Route::post('/tasks/{task}/subtasks',[TaskController::class,'addSubtask']);
  Route::patch('/tasks/{task}/subtasks/{subtask}',[TaskController::class,'updateSubtask']);
  Route::delete('/tasks/{task}/subtasks/{subtask}',[TaskController::class,'deleteSubtask']);
  Route::apiResource('tasks',TaskController::class)->except(['show']);
 });
});
