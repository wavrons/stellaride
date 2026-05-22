// Create OnboardingView for onboarding Part 1 (permissions)
// - Follows the design system: editorial serif headline, mono eyebrow, compliant button
// - Each step: explanation, then requests system permission
// - Covers Calendar/EventKit, Location/CoreLocation, HealthKit
// - Advances step-by-step, never skippable
// - On final step, sets onboardingPart1Complete = true on the current UserProfile, dismisses onboarding
// - All strings use NSLocalizedString for localization

import SwiftUI
import EventKit
import CoreLocation
import HealthKit
import SwiftData

struct OnboardingView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var modelContext
    @State private var step: Int = 0
    @State private var requesting: Bool = false
    @Query private var profiles: [UserProfile]
    
    private let steps: [OnboardingStep] = OnboardingStep.allSteps
    
    private var currentProfile: UserProfile? {
        profiles.first
    }
    
    var body: some View {
        ZStack {
            Color("Sand")
                .edgesIgnoringSafeArea(.all)
            VStack(spacing: 32) {
                Text(steps[step].eyebrow)
                    .font(.custom("DM Mono", size: 10))
                    .textCase(.uppercase)
                    .foregroundColor(Color("Teal"))
                Text(steps[step].headline)
                    .font(.custom("DM Serif Text", size: 28).italic())
                    .multilineTextAlignment(.leading)
                    .foregroundColor(Color("Navy"))
                Text(steps[step].body)
                    .font(.custom("DM Mono", size: 14))
                    .foregroundColor(Color("Navy"))
                    .multilineTextAlignment(.leading)
                    .padding(.top, 8)
                Spacer()
                Button {
                    advance()
                } label: {
                    Text(steps[step].button)
                        .frame(maxWidth: .infinity)
                        .padding()
                        .background(Color("Navy"))
                        .foregroundColor(Color("Sand"))
                        .cornerRadius(14)
                }
                .disabled(requesting)
            }
            .padding(.vertical, 64)
            .padding(.horizontal, 28)
        }
        .interactiveDismissDisabled() // Prevent swipe-down
    }
    
    private func advance() {
        requesting = true
        steps[step].requestPermission {
            requesting = false
            if step + 1 < steps.count {
                step += 1
            } else {
                if let profile = currentProfile {
                    profile.onboardingPart1Complete = true
                    try? modelContext.save()
                }
                dismiss()
            }
        }
    }
}

struct OnboardingStep {
    let eyebrow: String
    let headline: String
    let body: String
    let button: String
    let requestPermission: (@escaping () -> Void) -> Void
    
    static var allSteps: [OnboardingStep] {
        [
            OnboardingStep(
                eyebrow: NSLocalizedString("calendar", comment: "Onboarding eyebrow - calendar"),
                headline: NSLocalizedString("Know your windows.", comment: "Onboarding headline - calendar"),
                body: NSLocalizedString("So we know when you actually have a window to go.", comment: "Onboarding calendar explanation"),
                button: NSLocalizedString("Next", comment: "Next button"),
                requestPermission: { completion in
                    EKEventStore().requestAccess(to: .event) { _, _ in completion() }
                }
            ),
            OnboardingStep(
                eyebrow: NSLocalizedString("location", comment: "Onboarding eyebrow - location"),
                headline: NSLocalizedString("Arrive by context.", comment: "Onboarding headline - location"),
                body: NSLocalizedString("So we know how far you are and when you've arrived.", comment: "Onboarding location explanation"),
                button: NSLocalizedString("Next", comment: "Next button"),
                requestPermission: { completion in
                    let manager = CLLocationManager()
                    manager.requestAlwaysAuthorization()
                    // Simulate async, call completion after delay
                    DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) { completion() }
                }
            ),
            OnboardingStep(
                eyebrow: NSLocalizedString("healthkit", comment: "Onboarding eyebrow - health"),
                headline: NSLocalizedString("Sync your health.", comment: "Onboarding headline - health"),
                body: NSLocalizedString("So we can log your workouts without you doing it manually.", comment: "Onboarding health explanation"),
                button: NSLocalizedString("Finish", comment: "Finish button"),
                requestPermission: { completion in
                    let healthStore = HKHealthStore()
                    let typesToShare: Set = [
                        HKObjectType.quantityType(forIdentifier: .dietaryWater)!,
                        HKObjectType.workoutType()!
                    ]
                    let typesToRead: Set = [
                        HKObjectType.quantityType(forIdentifier: .activeEnergyBurned)!,
                        HKObjectType.quantityType(forIdentifier: .stepCount)!
                    ]
                    healthStore.requestAuthorization(toShare: typesToShare, read: typesToRead) { _, _ in completion() }
                }
            )
        ]
    }
}
