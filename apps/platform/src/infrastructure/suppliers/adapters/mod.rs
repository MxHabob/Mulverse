pub mod aitoolify;
pub mod canboso;
pub mod digikeyhub;
pub mod nexa_reseller;
pub mod noblok;
pub mod prodseller;
pub mod resellwithme;
pub mod scoopy;
pub mod storebat;

use crate::domain::commerce::SupplierKind;
use crate::infrastructure::suppliers::SupplierAdapter;

pub fn all_adapters() -> Vec<Box<dyn SupplierAdapter>> {
    vec![
        Box::new(canboso::CanbosoAdapter),
        Box::new(storebat::StoreBatAdapter),
        Box::new(nexa_reseller::NexaResellerAdapter::new(
            SupplierKind::SajidOfficial,
        )),
        Box::new(nexa_reseller::NexaResellerAdapter::new(
            SupplierKind::PaiWorld,
        )),
        Box::new(scoopy::ScoopyAdapter),
        Box::new(noblok::NoBlokAdapter),
        Box::new(prodseller::ProdSellerAdapter),
        Box::new(aitoolify::AiToolifyAdapter),
        Box::new(digikeyhub::DigiKeyHubAdapter),
        Box::new(resellwithme::ResellWithMeAdapter),
    ]
}
